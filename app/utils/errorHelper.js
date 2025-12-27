const parseErrorMessage = (error) => {
    if (!error) return 'An error occurred';
    
    const message = typeof error === 'string' ? error : (error.message || 'An error occurred');
    
    const parts = message.split(':');
    return parts[parts.length - 1].trim();
};

module.exports = { parseErrorMessage };