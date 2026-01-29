# SAP Sales Orders Export Tool

A Google Apps Script application that retrieves sales order data from SAP Business One Service Layer API and exports it to Google Sheets with enhanced data mapping and filtering capabilities.

## Overview

This tool connects to SAP Business One via the Service Layer REST API to extract sales order information, enriches the data with lookup tables for user-friendly descriptions, and exports the results to a structured Google Sheets format.

## Key Features

### 📊 Sales Order Data Extraction
- Retrieves orders by date or date range from SAP Business One
- Extracts both order header and line item details
- Supports real-time data fetching with fresh authentication

### 🔍 Data Enrichment
The tool automatically enriches raw SAP data with descriptive names:
- **Contact Information**: First name, last name, email, phone, mobile phone from contact persons
- **Delivery Zones**: Converts zone codes to descriptive names using User Defined Fields
- **Salespeople**: Maps salesperson codes to names with full pagination support
- **Shipping Methods**: Converts transportation codes to method names
- **Colors**: Maps color codes to color names for line items
- **Warehouse Locations**: Converts warehouse codes to location names

### 🎯 Smart Filtering
- **Item Code Filtering**: Exclude specific item types (freight, setup fees, etc.) from results
- **Filter Configuration**: Managed via Command tab starting at cell B5
- **Order Filtering**: Automatically skips orders with no remaining line items after filtering

### 📋 Comprehensive Field Mapping
Over 40 configurable fields including:
- Order information (number, dates, totals, customer details)
- Line item details (item codes, descriptions, quantities, prices)
- Contact information (full contact details for each order)
- Shipping and logistics (methods, warehouse locations, delivery zones)
- Sales information (salesperson, commissions)

### 📅 Date Formatting
- Automatic date formatting for display (MM/DD/YYYY)
- Handles SAP's ISO date format conversion
- Proper timezone handling

## File Structure

### Core Files
- **`Code.js`**: Main application logic, field configuration, and data processing
- **`shared/SAPUtils.js`**: SAP API integration, authentication, and lookup functions
- **`appsscript.json`**: Google Apps Script configuration
- **`.clasp.json`**: Google Apps Script deployment configuration

### Google Sheets Structure
- **Sales Orders Tab**: Main output with filtered and enriched order data
- **Command Tab**: Configuration interface with filter settings at B5+

## Configuration

### SAP Connection Settings
Located in `shared/SAPUtils.js`:
```javascript
const SAP_CONFIG = {
  SAP_BASE_URL: 'https://your-sap-server:50000/b1s/v1',
  COMPANY_DB: 'YOUR_COMPANY_DB',
  USERNAME: 'your_username',
  PASSWORD: 'your_password'
};
```

### Field Configuration
All field mappings and display settings are configurable in the `getFieldConfiguration()` function in `Code.js`. Each field includes:
- Display name for column headers
- Include/exclude flag for output
- Field type (order vs line item)
- Description for documentation

### Item Code Filtering
Configure excluded item codes in the Command tab:
- Start at cell B5
- Add one item code per row
- System reads down until blank cell
- Common exclusions: FREIGHT, SETUP-FEE, DISCOUNT, etc.

## Usage

### Basic Operations
1. **Get Today's Orders**: Click "Refresh Today's Orders" button
2. **Get Specific Date**: Enter date in B2, click "Get Sales Orders from B2"
3. **Get Date Range**: Enter dates in B2-B3, click "Get Range B2 to B3"

### Advanced Features
- **Real-time Filtering**: Update Command tab filter list anytime
- **Field Customization**: Modify field configuration to show/hide columns
- **Contact Lookup**: Automatic contact person data enrichment
- **Smart Caching**: Efficient lookup table caching for performance

## API Integration Details

### Authentication
- Uses SAP Business One Service Layer authentication
- Automatic session management with fresh auth per operation
- Proper session cleanup after operations

### Data Retrieval Methods
1. **Primary Order Fetch**: Direct orders endpoint with date filtering
2. **Contact Enrichment**: Individual order expansion with BusinessPartner data
3. **Lookup Tables**: Dedicated endpoints for reference data
4. **Pagination**: Automatic handling of SAP's 20-record pagination limits

### Supported SAP Endpoints
- `/Orders`: Main sales order data
- `/Orders(DocEntry)?$expand=BusinessPartner`: Contact information
- `/UserFieldsMD`: User defined field values (delivery zones)
- `/SalesPersons`: Salesperson information with pagination
- `/ShippingTypes`: Transportation methods
- `/Warehouses`: Warehouse location data
- Various color and reference tables

## Error Handling

### Robust Fallbacks
- Failed lookups return empty values rather than breaking the process
- Comprehensive error logging for troubleshooting
- Graceful degradation when optional data is unavailable

### Logging
- Detailed console logging for debugging
- Smart logging that reduces noise while preserving important information
- Error tracking for API failures and data issues

## Performance Features

### Optimized API Usage
- Minimal API calls through efficient lookup strategies
- Session reuse where possible
- Pagination handling for large datasets
- Contact lookup limited to first 20 orders to manage performance

### Data Processing
- Smart filtering before processing reduces memory usage
- Efficient field mapping with configurable includes/excludes
- Automatic column resizing for optimal display

## Deployment

### Prerequisites
- Google Apps Script project
- SAP Business One with Service Layer enabled
- Proper SAP user credentials with read access
- Google Sheets with proper tab structure

### Installation
1. Create new Google Apps Script project
2. Copy source files to project
3. Update SAP connection configuration
4. Deploy and authorize Google Sheets access
5. Create Command tab with filter configuration

## Troubleshooting

### Common Issues
- **Authentication Failures**: Check SAP credentials and server URL
- **Missing Data**: Verify field names match your SAP system
- **Filter Issues**: Ensure Command tab exists with proper format
- **Performance**: Reduce date ranges for large datasets

### Debug Features
- Field configuration reporting function
- Detailed API response logging
- Contact lookup debugging
- Filter list validation

## Security Notes
- SAP credentials are stored in the script (consider environment variables for production)
- Uses HTTPS for all API communications
- Proper session cleanup prevents hanging connections
- No sensitive data is logged in production mode

## Version History
This tool has evolved from a simple order retrieval script to a comprehensive data integration solution with advanced filtering, enrichment, and user-friendly output formatting.