import Order from '../models/Order.js';
import Product from '../models/Product.js';

export const createOrder = async (req, res) => {
  try {
    const { items, total } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items' });
    }

    // First, validate stock availability
    const stockValidation = [];
    for (const i of items) {
      const product = await Product.findById(i.productId);
      if (!product) {
        return res.status(404).json({ 
          success: false, 
          message: `Product with ID ${i.productId} not found` 
        });
      }
      
      const requestedQty = i.qty || 1;
      if (product.stockQty < requestedQty) {
        return res.status(400).json({ 
          success: false, 
          message: `Insufficient stock for ${product.name}. Available: ${product.stockQty}, Requested: ${requestedQty}` 
        });
      }
      
      stockValidation.push({ product, requestedQty });
    }

    // If stock validation passes, create order and update stock
    const detailed = [];
    for (const { product, requestedQty } of stockValidation) {
      // Update product stock
      product.stockQty -= requestedQty;
      await product.save();
      
      // Add to order details
      detailed.push({ 
        productId: product._id, 
        name: product.name, 
        price: product.price, 
        qty: requestedQty 
      });
    }

    const order = await Order.create({ 
      userId: req.user._id, 
      items: detailed, 
      total, 
      status: 'Paid' 
    });

    res.status(201).json({ 
      success: true, 
      data: order,
      message: 'Order placed successfully and stock updated'
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: 'Order not found' 
      });
    }

    // Check if user owns this order
    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to view this order' 
      });
    }

    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cancel order and restore stock
export const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: 'Order not found' 
      });
    }

    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to cancel this order' 
      });
    }

    if (order.status === 'Cancelled') {
      return res.status(400).json({ 
        success: false, 
        message: 'Order is already cancelled' 
      });
    }

    // Restore stock for each item
    for (const item of order.items) {
      const product = await Product.findById(item.productId);
      if (product) {
        product.stockQty += item.qty;
        await product.save();
      }
    }

    // Update order status
    order.status = 'Cancelled';
    await order.save();

    res.json({ 
      success: true, 
      message: 'Order cancelled and stock restored',
      data: order 
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};


