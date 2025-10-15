// Doctor photo utility function
export const getDoctorPhoto = (name) => {
    if (!name) return '/petbg.jpg';
    
    const nameLower = name.toLowerCase();
    
    // More specific matching for better accuracy
    if (nameLower.includes('niluka') || nameLower.includes('fernando')) {
        return '/niluka.jpg';
    } else if (nameLower.includes('rukshan') || nameLower.includes('silva')) {
        return '/rukshan.jpg';
    } else if (nameLower.includes('samantha') || nameLower.includes('perera')) {
        return '/samanthi.jpg';
    }
    
    // Fallback to default photo
    return '/petbg.jpg';
};

// Doctor photo with error handling
export const getDoctorPhotoWithFallback = (name, onError) => {
    const photoUrl = getDoctorPhoto(name);
    
    return {
        src: photoUrl,
        onError: onError || (() => {
            console.warn(`Failed to load doctor photo for: ${name}`);
        })
    };
};

// Debug function to check photo mapping
export const debugDoctorPhoto = (name) => {
    const photo = getDoctorPhoto(name);
    console.log(`Doctor: ${name} -> Photo: ${photo}`);
    return photo;
};
