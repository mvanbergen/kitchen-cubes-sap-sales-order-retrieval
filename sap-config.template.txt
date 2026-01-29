/**
 * SAP Business One Configuration Template
 *
 * SECURITY NOTICE: Do NOT commit actual credentials to version control
 *
 * Instructions:
 * 1. Copy this file to 'sap-config.js' in the same directory
 * 2. Replace the placeholder values with your actual SAP credentials
 * 3. The actual config file is ignored by git for security
 */

// Configuration object - update these values for your SAP environment
const SAP_CONFIG = {
  // SAP Service Layer URL - include full path with port
  SAP_BASE_URL: 'https://YOUR_SAP_SERVER:50000/b1s/v1',

  // SAP Company Database identifier
  COMPANY_DB: 'YOUR_COMPANY_DATABASE',

  // SAP User credentials - use service account with appropriate permissions
  USERNAME: 'your_sap_username',
  PASSWORD: 'your_sap_password'
};

// Export for use in other modules (if using modules)
// For Google Apps Script, this will be available globally