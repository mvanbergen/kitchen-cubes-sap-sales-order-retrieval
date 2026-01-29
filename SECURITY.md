# Security Configuration Guide

## Overview
This project requires SAP Business One credentials to function. These credentials are **never committed to version control** for security reasons.

## Setup Instructions

### 1. Configure SAP Credentials

**Step 1**: Copy the template configuration
```bash
cp sap-config.template.js sap-config.js
```

**Step 2**: Edit `sap-config.js` with your actual credentials
```javascript
const SAP_CONFIG = {
  SAP_BASE_URL: 'https://your-sap-server:50000/b1s/v1',
  COMPANY_DB: 'YOUR_COMPANY_DATABASE',
  USERNAME: 'your_sap_username',
  PASSWORD: 'your_sap_password'
};
```

### 2. Google Apps Script Deployment

For Google Apps Script deployment:

1. **Upload files in this order**:
   - `sap-config.js` (with actual credentials)
   - `shared/SAPUtils.js`
   - `Code.js`
   - `appsscript.json`

2. **File Order Importance**:
   - `sap-config.js` must be loaded first to make `SAP_CONFIG` available globally
   - Google Apps Script executes files in alphabetical order by default

3. **Alternative Approach**:
   - Include the SAP_CONFIG directly in `shared/SAPUtils.js` for Google Apps Script deployment
   - Use the template values as placeholders in the repository

## Security Best Practices

### What's Protected
- ✅ SAP credentials are in separate config files
- ✅ Config files are excluded from version control (.gitignore)
- ✅ Template files provide guidance without exposing credentials
- ✅ Documentation explains secure deployment practices

### Required SAP Permissions
The SAP user account needs the following minimum permissions:
- Read access to Orders table (ORDR)
- Read access to BusinessPartners table (OCRD)
- Read access to Contact Persons (OCPR)
- Read access to SalesPersons (OSLP)
- Read access to Warehouses (OWHS)
- Read access to Shipping Types (OSHP)
- Access to UserFieldsMD for User Defined Fields

### Network Security
- All API communications use HTTPS
- SAP Service Layer should be configured with proper SSL certificates
- Consider IP restrictions for SAP Service Layer access if possible

## File Security

### Files Excluded from Version Control
```
sap-config.js           # Actual credentials
.clasp.json            # Google Apps Script deployment config
credentials.json       # Any additional credential files
.env files            # Environment variables
```

### Files Included in Repository
```
sap-config.template.js  # Template with placeholder values
shared/SAPUtils.js     # SAP integration (with placeholder config)
Code.js               # Main application logic
README.md             # User documentation
TECHNICAL_ARCHITECTURE.md  # Technical documentation
SECURITY.md           # This security guide
```

## Deployment Checklist

### Before Deployment
- [ ] Copy template to actual config file
- [ ] Update config with real credentials
- [ ] Test connection to SAP Service Layer
- [ ] Verify Google Apps Script file upload order
- [ ] Test authentication and basic functionality

### Production Considerations
- [ ] Use dedicated SAP service account (not personal credentials)
- [ ] Implement credential rotation if possible
- [ ] Monitor SAP user activity logs
- [ ] Document credential recovery procedures
- [ ] Consider using Google Apps Script Properties Service for credentials

## Alternative Credential Management

### Google Apps Script Properties Service
For enhanced security in Google Apps Script, consider using Properties Service:

```javascript
// Store credentials in Properties Service
const properties = PropertiesService.getScriptProperties();
const SAP_CONFIG = {
  SAP_BASE_URL: properties.getProperty('SAP_BASE_URL'),
  COMPANY_DB: properties.getProperty('COMPANY_DB'),
  USERNAME: properties.getProperty('SAP_USERNAME'),
  PASSWORD: properties.getProperty('SAP_PASSWORD')
};
```

Benefits:
- Credentials stored encrypted by Google
- Not visible in source code
- Can be updated without code changes
- Supports different credentials per deployment

## Troubleshooting

### Common Security Issues
1. **Authentication Failures**: Verify credentials in config file
2. **File Not Found**: Ensure config file exists and is properly named
3. **Permission Errors**: Verify SAP user has required table access
4. **HTTPS Errors**: Check SAP Service Layer SSL certificate configuration

### Getting Help
- Review SAP Service Layer documentation for authentication requirements
- Check Google Apps Script execution logs for credential loading issues
- Verify network connectivity to SAP server
- Test SAP credentials using SAP Business One client or other tools first