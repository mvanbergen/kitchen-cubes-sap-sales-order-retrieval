# SAP Sales Orders Export Tool - Technical Architecture

## System Overview

A Google Apps Script-based integration that bridges SAP Business One Service Layer REST API with Google Sheets, providing real-time sales order data extraction, transformation, and presentation with advanced filtering and data enrichment capabilities.

### Architecture Principles
- **Separation of Concerns**: Clear separation between SAP integration, data transformation, and presentation layers
- **Configuration-Driven**: Field mappings, filters, and connections externalized for maintainability
- **Graceful Degradation**: System continues functioning even when optional lookups fail
- **Performance Optimization**: Minimal API calls with efficient caching and pagination handling
- **Stateless Operations**: Each operation includes fresh authentication to prevent session timeout issues

### Technology Stack
- **Runtime Platform**: Google Apps Script (V8 JavaScript Engine)
- **Data Source**: SAP Business One Service Layer REST API v1
- **Data Presentation**: Google Sheets with programmatic worksheet management
- **Authentication**: SAP B1 session-based authentication with automatic lifecycle management
- **Data Format**: JSON for API communication, structured arrays for Google Sheets output

## Architecture Components

### 1. Core Application Layer (`Code.js`)
**Purpose**: Main application logic, field configuration management, and data transformation orchestration

#### Key Functions:

**`getFieldConfiguration()`** - Centralized Field Mapping Engine
- **Location**: Lines 199-295
- **Returns**: Object with 40+ field definitions
- **Structure**: Each field contains displayName, include flag, type, and description
- **Modification Point**: Single location to add/remove/modify output fields
- **Examples**:
  ```javascript
  'DocNum': { displayName: 'Order Number', include: true, type: 'order' }
  'ItemCode': { displayName: 'Item Code', include: true, type: 'lineitem' }
  ```

**`writeSalesOrdersToWorksheet()`** - Main Data Processing Pipeline
- **Location**: Lines 334-611
- **Input**: Sales orders data object with lookup tables
- **Process Flow**:
  1. Get item code filter list from Command tab
  2. Extract lookup tables (contacts, delivery zones, salespeople, etc.)
  3. Filter line items based on exclusion list
  4. Apply field mappings with data transformation
  5. Handle special cases (dates, lookups, concatenations)
  6. Write to Google Sheets with auto-formatting
- **Performance**: Processes line-by-line for memory efficiency

**`getSalesOrdersByDate()`** - Primary Entry Point
- **Location**: Lines 673-717
- **Parameters**: targetDate (string or Date object), clearExisting flag
- **Responsibilities**:
  1. Date format validation and conversion
  2. Delegates to SAPUtils for data retrieval
  3. Calls worksheet processing pipeline
  4. Error handling with user-friendly messages
- **Integration Points**: Connects UI actions to backend processing

**`getItemCodeFilterList()`** - Dynamic Filter Configuration
- **Location**: Lines 618-655
- **Source**: Command tab starting at B5
- **Algorithm**: Reads down column B until blank cell encountered
- **Safety**: 1000-row limit prevents infinite loops
- **Return**: Array of item codes to exclude from processing
- **Usage**: Applied in line item filtering before data transformation

#### Field Configuration Architecture:
```javascript
{
  'FieldName': {
    displayName: 'Column Header',
    include: true/false,           // Output inclusion flag
    type: 'order'|'lineitem',      // Data source type
    description: 'Field purpose'   // Documentation
  }
}
```

#### Data Processing Pipeline:
1. **Authentication & Retrieval**: Delegate to SAPUtils for data fetching
2. **Filter Application**: Apply item code exclusions from Command tab
3. **Data Enrichment**: Apply lookup table mappings for human-readable values
4. **Field Mapping**: Transform SAP fields to configured output format
5. **Output Generation**: Write to Google Sheets with proper formatting

### 2. SAP Integration Layer (`shared/SAPUtils.js`)
**Purpose**: SAP Business One Service Layer API abstraction and data access optimization

#### Authentication Strategy:

**Fresh Authentication Pattern** - Stateless Session Management
- **Implementation**: `authenticateWithSAP()` function (Lines 18-97)
- **Method**: POST to `/Login` endpoint with company DB, username, password
- **Session Extraction**: Parses `B1SESSION` cookie from Set-Cookie header
- **Validation**: Comprehensive header checking with fallback parsing methods
- **Error Handling**: Detailed logging with response codes and error messages

**Session Lifecycle Management**
- **Pattern**: Login → Operation → Logout cycle for each major operation
- **Timeout Prevention**: Fresh sessions eliminate timeout-related failures
- **Resource Cleanup**: Explicit logout calls prevent session leakage
- **Error Recovery**: Failed operations trigger fresh authentication retry

**Combined Operations Pattern**
- **`getOrdersWithFreshAuth()`** (Lines 149-286): Single-operation authentication
- **Benefits**: Minimizes session exposure time, reduces timeout risk
- **Implementation**: Login → Orders fetch → Logout in single function
- **Performance**: Optimized for reliability over session reuse

#### API Endpoint Mapping:

**Primary Data Endpoints**:
- **`/Orders?$filter=DocDate eq 'YYYY-MM-DD'`** - Main order retrieval
  - **Function**: `getOrdersWithFreshAuth()` (Line 151)
  - **Returns**: Complete order objects with DocumentLines
  - **Fields**: All order header fields plus line item details
  - **Performance**: Single call retrieves all order data for specified date

**Contact Data Enrichment**:
- **`/Orders(DocEntry)?$expand=BusinessPartner`** - Individual order expansion
  - **Function**: `getContactsLookup()` (Lines 491-575)
  - **Strategy**: Individual order lookup for contact person details
  - **Data Source**: BusinessPartner.ContactEmployees array
  - **Mapping**: ContactPersonCode matches InternalCode for correct contact
  - **Limitation**: First 20 orders only for performance management

**User Defined Fields**:
- **`/UserFieldsMD?$filter=Name eq 'DeliveryZone' and TableName eq 'ORDR'`**
  - **Function**: `getDeliveryZonesLookup()` (Lines 567-578)
  - **Purpose**: Maps delivery zone codes to descriptive names
  - **Structure**: ValidValuesMD array with Value/Description pairs
  - **Implementation**: Direct field metadata query

**Reference Data Endpoints**:
- **`/SalesPersons`** - Salesperson lookup with pagination
  - **Function**: `getSalesPeopleLookup()` (Lines 580-678)
  - **Pagination**: Automatic handling of 20-record SAP limit
  - **Implementation**: `$top=20&$skip=N` pattern
  - **Performance**: Retrieves all salespeople in system

- **`/Warehouses`** - Warehouse location lookup
  - **Function**: `getWarehouseLocationsLookup()` (Lines 425-466)
  - **Mapping**: WarehouseCode to WarehouseName
  - **Fallback**: Empty object on failure

- **`/ShippingTypes`** - Transportation method lookup
  - **Function**: `getShippingMethodsLookup()` (Lines 377-418)
  - **Mapping**: TransportationCode to descriptive names
  - **Usage**: Shipping method name resolution

#### Lookup Table Architecture:

**Consistent Pattern Implementation**:
Each lookup function follows a standardized pattern for reliability and maintainability:

1. **Primary Method**: Direct API call to working endpoint
   - **Implementation**: Single try-catch block with primary endpoint
   - **Success Path**: Process response data and build lookup object
   - **Response Validation**: Check for 200 status code and valid data structure

2. **Error Handling**: Graceful degradation with empty object return
   - **Philosophy**: Never break the main process due to lookup failures
   - **Implementation**: Return `{}` on any failure
   - **Logging**: Comprehensive error information for troubleshooting
   - **User Impact**: Fields show codes instead of descriptions when lookups fail

3. **Logging**: Structured logging for troubleshooting
   - **Success Logging**: Record number of mappings loaded
   - **Failure Logging**: HTTP status codes, error messages, endpoint details
   - **Debug Information**: Sample data structures for validation
   - **Performance Metrics**: Processing time and record counts

4. **Caching**: Session-level caching for performance optimization
   - **Scope**: Within single operation cycle
   - **Implementation**: Store lookup tables in memory during processing
   - **Lifecycle**: Destroyed after worksheet writing completes
   - **Benefits**: Prevents redundant API calls during field mapping

#### Pagination Strategy:

**SAP B1 Service Layer Constraints**:
- **Hard Limit**: 20 records maximum per request
- **No Override**: `$top=1000` still returns only 20 records
- **Pagination Required**: Must use `$skip` parameter for additional records

**Implementation Pattern**:
```javascript
let skip = 0;
const pageSize = 20;
let hasMoreRecords = true;

while (hasMoreRecords) {
  const url = `${endpoint}?$top=${pageSize}&$skip=${skip}`;
  const response = UrlFetchApp.fetch(url, options);
  const data = JSON.parse(response.getContentText());

  const recordsInPage = data.value ? data.value.length : 0;

  // Process records
  data.value.forEach(record => processRecord(record));

  // Check continuation
  hasMoreRecords = (recordsInPage >= pageSize);
  skip += pageSize;

  // Safety check
  if (skip > 1000) break;
}
```

**Specific Implementation - Salespeople Pagination**:
- **Function**: `getSalesPeopleLookup()` (Lines 582-678)
- **Problem Solved**: Missing salesperson codes 20, 22, 24 beyond first page
- **Solution**: Complete pagination retrieval of all salespeople
- **Performance**: Typically 2-3 pages for most implementations
- **Safety**: 1000-record limit prevents infinite loops

### 3. Configuration Management
**Purpose**: Externalized configuration for deployment flexibility

#### SAP Connection Configuration:
**Location**: `shared/SAPUtils.js` Lines 7-12
**Structure**:
```javascript
const SAP_CONFIG = {
  SAP_BASE_URL: 'https://sld.kitchen.privatcloud.biz:50000/b1s/v1',
  COMPANY_DB: 'SBOKITCHENCUBESPRD',
  USERNAME: 'manager',
  PASSWORD: 'cfbs'
};
```

**Configuration Details**:
- **SAP_BASE_URL**: Complete Service Layer endpoint including port 50000
- **COMPANY_DB**: SAP Business One company database identifier
- **USERNAME/PASSWORD**: SAP B1 user credentials with appropriate permissions
- **Security Note**: Credentials stored in code (consider external secret management for production)

**Required SAP Permissions**:
- Read access to Orders table (ORDR)
- Read access to BusinessPartners table (OCRD)
- Read access to ContactEmployees (OCPR)
- Read access to SalesPersons, Warehouses, ShippingTypes
- Access to UserFieldsMD for delivery zones

#### Google Apps Script Configuration:
**File**: `appsscript.json`
```json
{
  "timeZone": "America/Chicago",
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "dependencies": {}
}
```

**Configuration Significance**:
- **timeZone**: Critical for date formatting functions (`Utilities.formatDate()`)
- **exceptionLogging**: Error tracking for production debugging
- **runtimeVersion**: V8 engine for modern JavaScript features
- **dependencies**: No external libraries required

#### Field Configuration System:
**Location**: `Code.js` `getFieldConfiguration()` function
**Purpose**: Central control over output fields and formatting

**Configuration Structure**:
```javascript
'FieldName': {
  displayName: 'Human Readable Column Header',
  include: true|false,          // Controls output inclusion
  type: 'order'|'lineitem',     // Data source classification
  description: 'Documentation'  // Purpose and usage notes
}
```

**Configuration Categories**:
- **Order Fields**: Header-level information (dates, customer, totals)
- **Line Item Fields**: Item-specific data (codes, quantities, prices)
- **Lookup Fields**: Resolved descriptive names (contact info, shipping methods)
- **Calculated Fields**: Derived values (contact full name, formatted dates)

**Modification Process**:
1. Add/modify field definition in `getFieldConfiguration()`
2. Add transformation logic in `writeSalesOrdersToWorksheet()` if needed
3. Test with sample data to validate output
4. Deploy changes via clasp push

#### Runtime Configuration:
**Item Code Filtering**:
- **Source**: Command tab, starting at cell B5
- **Format**: One item code per cell, reading downward
- **Termination**: First blank cell stops reading
- **Usage**: Excludes matching line items from output
- **Common Exclusions**: FREIGHT, SETUP-FEE, DISCOUNT codes

**Google Sheets Structure Requirements**:
- **Sales Orders Tab**: Main output destination
- **Command Tab**: Configuration and filtering control
- **Cell B2**: Single date input for order retrieval
- **Cells B2-B3**: Date range input for batch processing

## Data Flow Architecture

### 1. Order Retrieval Flow

**Complete Data Flow Process**:
```
User Action (Button/Manual) → Date Validation → getSalesOrdersByDate()
                                              ↓
                           authenticateWithSAP() ← getOrdersWithFreshAuth()
                                              ↓
                          SAP Service Layer ← Orders API Call (/Orders?$filter=DocDate eq 'date')
                                              ↓
                           Raw Orders Data → Build Lookup Tables (Parallel API Calls)
                                              ↓
                      Contact Enrichment ← getContactsLookup() (First 20 Orders)
                      Delivery Zones ← getDeliveryZonesLookup()
                      Salespeople ← getSalesPeopleLookup() (Paginated)
                      Shipping Methods ← getShippingMethodsLookup()
                      Warehouses ← getWarehouseLocationsLookup()
                                              ↓
                       Data Processing Pipeline → writeSalesOrdersToWorksheet()
                                              ↓
                    Filter Line Items → Apply Field Mappings → Transform Data → Google Sheets Output
```

**Timing and Performance**:
- **Authentication**: ~1-2 seconds
- **Order Retrieval**: ~2-5 seconds (depends on order count)
- **Lookup Tables**: ~10-15 seconds (parallel execution)
- **Data Processing**: ~5-10 seconds (depends on line item count)
- **Total Operation**: ~20-30 seconds for typical daily batch

### 2. Contact Enrichment Flow

**Detailed Contact Resolution Process**:
```
Input: Order with ContactPersonCode → Individual Order Expansion API Call
                                   ↓
/Orders(DocEntry)?$expand=BusinessPartner&$select=DocEntry,ContactPersonCode,BusinessPartner
                                   ↓
Response: orderData.BusinessPartner.ContactEmployees[] Array
                                   ↓
Array Search: Find contact where contact.InternalCode === order.ContactPersonCode
                                   ↓
Extract Fields: FirstName, LastName, E_Mail, Phone1, MobilePhone
                                   ↓
Store by DocEntry: contactsLookup[order.DocEntry] = {contact object}
                                   ↓
Field Mapping: DocEntry lookup during worksheet processing
                                   ↓
Output Fields: ContactFirstName, ContactLastName, ContactFullName, ContactEmail, ContactPhone, ContactMobilePhone
```

**Contact Enrichment Constraints**:
- **Performance Limit**: First 20 orders only to manage API call volume
- **API Strategy**: Individual expansion calls rather than bulk BusinessPartner query
- **Fallback Behavior**: Empty fields when contact lookup fails
- **Key Matching**: String comparison between ContactPersonCode and InternalCode

### 3. Filtering Pipeline

**Multi-Stage Filtering Architecture**:
```
Raw Order Data → Order-Level Validation (Has DocumentLines?)
                               ↓
           Item Code Filter Application (getItemCodeFilterList())
                               ↓
Command Tab B5+ → Read Item Codes → Build Exclusion Array
                               ↓
   order.DocumentLines.filter(item => !exclusionList.includes(item.ItemCode))
                               ↓
           Filtered Line Items → Zero Items Check
                               ↓
      If filteredItems.length === 0 → Skip Entire Order
                               ↓
           Process Remaining Items → Field Mapping Pipeline
```

**Filter Implementation Details**:
- **Filter Source**: Google Sheets Command tab, dynamic configuration
- **Filter Logic**: Exact string matching on ItemCode field
- **Filter Scope**: Line item level, can result in order-level exclusion
- **Performance**: Pre-filtering reduces downstream processing overhead
- **Logging**: Records filtered items and skipped orders for audit trail

### 4. Data Transformation Pipeline

**Field Mapping and Transformation Process**:
```
Filtered Line Items → Field Configuration Loop (getIncludedFieldNames())
                                   ↓
For Each Field → Check Field Type (order vs lineitem)
                                   ↓
              → Apply Special Case Logic:
                   - Contact Fields: DocEntry lookup
                   - Date Fields: Format conversion (ISO → MM/DD/YYYY)
                   - Lookup Fields: Code-to-name resolution
                   - Calculated Fields: Concatenation (ContactFullName)
                                   ↓
              → Standard Field Extraction: lineItem[field] || order[field]
                                   ↓
              → Value Validation and Default Handling
                                   ↓
Google Sheets Row Array → Batch Write to Worksheet
```

## SAP Business One Entity Data Flow

### SAP Entity Mapping and API Endpoints

#### Primary Sales Order Entity (ORDR)
**SAP Table**: `ORDR` (Sales Orders Header)
**Service Layer Entity**: `Orders`
**API Endpoint**: `https://sld.kitchen.privatcloud.biz:50000/b1s/v1/Orders`

**Primary Data Retrieval URL**:
```
GET /b1s/v1/Orders?$filter=DocDate eq '2026-01-29'
```

**Key Fields Extracted**:
- `DocEntry` (Primary Key) → Order ID
- `DocNum` (User Document Number) → Order Number
- `DocDate` (Document Date) → Order Date
- `DocDueDate` (Due Date) → Delivery Date
- `ReqDate` (Required Date) → Load Date
- `CardCode` (Customer Code) → Customer Code
- `CardName` (Customer Name) → Customer Name
- `ContactPersonCode` (Contact Person Code) → Links to OCPR
- `SalesPersonCode`/`SlpCode` (Salesperson Code) → Links to OSLP
- `TransportationCode` → Links to OSHP
- `U_DeliveryZone` (User Defined Field) → Delivery Zone Code
- `U_Warehouse_Loc` (User Defined Field) → Warehouse Location

#### Sales Order Line Items Entity (RDR1)
**SAP Table**: `RDR1` (Sales Orders Lines)
**Service Layer Entity**: `DocumentLines` (within Orders)
**Access Method**: Included automatically with Orders entity

**Key Fields Extracted**:
- `LineNum` (Line Number) → Line Number
- `ItemCode` (Item Code) → Item Code
- `Dscription` (Description) → Item Description
- `Quantity` (Quantity) → Quantity
- `Price` (Unit Price) → Unit Price
- `LineTotal` (Line Total) → Line Total
- `WhsCode` (Warehouse Code) → Warehouse
- `U_CF_Color` (User Defined Field) → Color Code

#### Contact Persons Entity (OCPR)
**SAP Table**: `OCPR` (Contact Persons)
**Service Layer Entity**: `ContactEmployees` (via BusinessPartner expansion)
**API Endpoint Pattern**: Individual order expansion for contact details

**Contact Enrichment URL**:
```
GET /b1s/v1/Orders(DocEntry)?$expand=BusinessPartner&$select=DocEntry,ContactPersonCode,BusinessPartner
```

**Contact Data Path**: `response.BusinessPartner.ContactEmployees[]`
**Matching Logic**: `contact.InternalCode === order.ContactPersonCode`

**Key Fields Extracted**:
- `InternalCode` (Internal Code) → Contact Person ID
- `FirstName` (First Name) → Contact First Name
- `LastName` (Last Name) → Contact Last Name
- `Name` (Full Name) → Contact Name
- `E_Mail` (Email) → Contact Email
- `Phone1` (Phone) → Contact Phone
- `MobilePhone` (Mobile Phone) → Contact Mobile Phone

#### Business Partners Entity (OCRD)
**SAP Table**: `OCRD` (Business Partners Master Data)
**Service Layer Entity**: `BusinessPartner`
**Access Method**: Expanded with Orders for contact information
**Purpose**: Container for ContactEmployees data

#### Salespeople Entity (OSLP)
**SAP Table**: `OSLP` (Sales Persons)
**Service Layer Entity**: `SalesPersons`
**API Endpoint**: `https://sld.kitchen.privatcloud.biz:50000/b1s/v1/SalesPersons`

**Paginated Retrieval URLs**:
```
GET /b1s/v1/SalesPersons?$top=20&$skip=0
GET /b1s/v1/SalesPersons?$top=20&$skip=20
GET /b1s/v1/SalesPersons?$top=20&$skip=40
... (continue until recordCount < 20)
```

**Key Fields Extracted**:
- `SalesEmployeeCode` (Salesperson Code) → Primary Key
- `SalesEmployeeName` (Salesperson Name) → Descriptive Name
- `Active` (Active Status) → Status Flag

#### Shipping Methods Entity (OSHP)
**SAP Table**: `OSHP` (Shipping Types)
**Service Layer Entity**: `ShippingTypes`
**API Endpoint**: `https://sld.kitchen.privatcloud.biz:50000/b1s/v1/ShippingTypes`

**Retrieval URL**:
```
GET /b1s/v1/ShippingTypes
```

**Key Fields Extracted**:
- `Code` (Shipping Code) → Transportation Code
- `Name` (Shipping Name) → Transportation Method Name

#### Warehouse Entity (OWHS)
**SAP Table**: `OWHS` (Warehouses)
**Service Layer Entity**: `Warehouses`
**API Endpoint**: `https://sld.kitchen.privatcloud.biz:50000/b1s/v1/Warehouses`

**Retrieval URL**:
```
GET /b1s/v1/Warehouses
```

**Key Fields Extracted**:
- `WarehouseCode` (Warehouse Code) → Primary Key
- `WarehouseName` (Warehouse Name) → Descriptive Name

#### User Defined Fields - Delivery Zones
**SAP Table**: User Defined Field on `ORDR`
**Service Layer Entity**: `UserFieldsMD`
**API Endpoint**: `https://sld.kitchen.privatcloud.biz:50000/b1s/v1/UserFieldsMD`

**Delivery Zone UDF Retrieval URL**:
```
GET /b1s/v1/UserFieldsMD?$filter=Name eq 'DeliveryZone' and TableName eq 'ORDR'
```

**Response Structure**: `response.value[0].ValidValuesMD[]`
**Key Fields Extracted**:
- `Value` (Zone Code) → Delivery Zone Code
- `Description` (Zone Description) → Delivery Zone Name

### Complete SAP Data Flow with Entity Relationships

#### 1. Primary Order Retrieval Flow
```
ORDR (Orders) ←─ GET /Orders?$filter=DocDate eq 'date'
│
├── RDR1 (DocumentLines) [Automatic inclusion]
│   ├── ItemCode → Item identification
│   ├── U_CF_Color → Links to color lookup table
│   └── WhsCode → Links to OWHS (Warehouses)
│
├── ContactPersonCode → Links to OCPR via BusinessPartner expansion
├── SalesPersonCode → Links to OSLP (SalesPersons)
├── TransportationCode → Links to OSHP (ShippingTypes)
├── U_DeliveryZone → Links to UserFieldsMD
└── CardCode → Customer identification
```

#### 2. Contact Enrichment Entity Flow
```
ORDR.ContactPersonCode → Individual Order Expansion
│
└── GET /Orders(DocEntry)?$expand=BusinessPartner
    │
    └── OCRD.ContactEmployees[] (OCPR records)
        │
        └── Match: InternalCode === ContactPersonCode
            ├── FirstName → ContactFirstName
            ├── LastName → ContactLastName
            ├── Name → ContactName
            ├── E_Mail → ContactEmail
            ├── Phone1 → ContactPhone
            └── MobilePhone → ContactMobilePhone
```

#### 3. Reference Data Entity Relationships
```
OSLP (SalesPersons) ←─ GET /SalesPersons (paginated)
├── SalesEmployeeCode → ORDR.SalesPersonCode
└── SalesEmployeeName → Descriptive resolution

OSHP (ShippingTypes) ←─ GET /ShippingTypes
├── Code → ORDR.TransportationCode
└── Name → Descriptive resolution

OWHS (Warehouses) ←─ GET /Warehouses
├── WarehouseCode → RDR1.WhsCode
└── WarehouseName → Descriptive resolution

UserFieldsMD (Delivery Zones) ←─ GET /UserFieldsMD?filter...
├── Value → ORDR.U_DeliveryZone
└── Description → Descriptive resolution
```

#### 4. Complete API Call Sequence with SAP Entities

**Step 1 - Primary Data Extraction**:
```
Authentication: POST /b1s/v1/Login
Primary Orders: GET /b1s/v1/Orders?$filter=DocDate eq 'YYYY-MM-DD'
Result: ORDR records with embedded RDR1 (DocumentLines)
```

**Step 2 - Reference Data Lookups (Parallel)**:
```
Salespeople:    GET /b1s/v1/SalesPersons (OSLP entity, paginated)
Shipping:       GET /b1s/v1/ShippingTypes (OSHP entity)
Warehouses:     GET /b1s/v1/Warehouses (OWHS entity)
Delivery Zones: GET /b1s/v1/UserFieldsMD?$filter=Name eq 'DeliveryZone' and TableName eq 'ORDR'
```

**Step 3 - Contact Enrichment (Sequential for first 20 orders)**:
```
For each order with ContactPersonCode:
GET /b1s/v1/Orders(DocEntry)?$expand=BusinessPartner&$select=DocEntry,ContactPersonCode,BusinessPartner
Result: OCRD.ContactEmployees (OCPR) data via BusinessPartner expansion
```

**Step 4 - Session Cleanup**:
```
Logout: POST /b1s/v1/Logout
```

### SAP Field Name Mapping

#### Direct SAP Field Mappings
| SAP Field Name | SAP Table | Output Column | Description |
|---|---|---|---|
| `DocEntry` | ORDR | Order ID | Primary key (excluded from output) |
| `DocNum` | ORDR | Order Number | User-visible document number |
| `DocDate` | ORDR | Order Date | Document creation date |
| `DocDueDate` | ORDR | Delivery Date | Order delivery due date |
| `ReqDate` | ORDR | Load Date | Required/load date |
| `CardCode` | ORDR | Customer Code | Business partner code |
| `CardName` | ORDR | Customer Name | Business partner name |
| `ItemCode` | RDR1 | Item Code | Product identifier |
| `Dscription` | RDR1 | Item Description | Product description |
| `Quantity` | RDR1 | Quantity | Ordered quantity |
| `Price` | RDR1 | Unit Price | Unit price |
| `LineTotal` | RDR1 | Line Total | Extended amount |

#### Lookup-Resolved Field Mappings
| SAP Source Field | Links To | Lookup Table | Output Column |
|---|---|---|---|
| `SalesPersonCode` | OSLP.SalesEmployeeCode | SalesPersons | Salesperson |
| `TransportationCode` | OSHP.Code | ShippingTypes | Shipping Method |
| `WhsCode` | OWHS.WarehouseCode | Warehouses | Warehouse Location |
| `U_DeliveryZone` | UserFieldsMD.Value | UserFieldsMD | Delivery Zone |
| `ContactPersonCode` | OCPR.InternalCode | ContactEmployees | Contact Fields |

#### Contact Field Expansion
| OCPR Field | Output Column | Transformation |
|---|---|---|
| `FirstName` | Contact First Name | Direct mapping |
| `LastName` | Contact Last Name | Direct mapping |
| `FirstName` + `LastName` | Contact Full Name | Concatenated with space |
| `E_Mail` | Contact Email | Direct mapping |
| `Phone1` | Contact Phone | Direct mapping |
| `MobilePhone` | Contact Mobile Phone | Direct mapping |

## Technical Implementation Details

### 1. Error Handling Strategy
**Philosophy**: Graceful degradation with comprehensive logging

#### Patterns:
- **Lookup Failures**: Return empty objects `{}` rather than breaking the process
- **API Timeouts**: Fresh authentication retry for session-related failures
- **Missing Data**: Empty string defaults with optional logging for troubleshooting
- **Sheet Access**: Validation of required tabs and ranges with user-friendly error messages

### 2. Performance Optimization

#### API Call Optimization:
- **Minimal Requests**: Single order fetch + targeted lookup calls
- **Contact Lookup Limits**: First 20 orders only to manage API load
- **Session Reuse**: Where possible within single operation cycles
- **Efficient Filtering**: Pre-filter at source rather than post-processing

#### Memory Management:
- **Streaming Processing**: Process orders individually rather than loading all in memory
- **Lookup Table Caching**: Session-level caching prevents redundant API calls
- **Garbage Collection**: Explicit cleanup of large objects after processing

### 3. Data Transformation Architecture

#### Field Mapping Strategy:
```javascript
// Centralized mapping with special case handling
if (fieldName === 'SpecialField') {
  // Custom transformation logic
  value = transformFunction(sourceData);
} else {
  // Standard field extraction
  value = lineItem[fieldName] || order[fieldName] || '';
}
```

#### Date Handling:
```javascript
// SAP ISO format → Display format transformation
if (isDateField && value) {
  const date = new Date(value);
  value = Utilities.formatDate(date, Session.getScriptTimeZone(), 'MM/dd/yyyy');
}
```

#### Contact Data Normalization:
```javascript
// Multiple source fields → Unified contact object
{
  name: fullName || `${firstName} ${lastName}`.trim(),
  firstName: contact.FirstName || '',
  lastName: contact.LastName || '',
  fullName: `${firstName} ${lastName}`.trim(),
  email: contact.E_Mail || '',
  phone: contact.Phone1 || '',
  mobilePhone: contact.MobilePhone || ''
}
```

## Integration Patterns

### 1. SAP Business One Service Layer Integration
**Authentication Pattern**: Stateless session management
```javascript
function operationWithAuth(params) {
  const sessionCookie = authenticateWithSAP();
  try {
    return performOperation(sessionCookie, params);
  } finally {
    logout(sessionCookie);
  }
}
```

### 2. Google Sheets Integration
**Worksheet Management Pattern**:
```javascript
// Dynamic worksheet access with creation fallback
function getSalesOrdersWorksheet(clearExisting = false) {
  const sheet = spreadsheet.getSheetByName('Sales Orders');
  if (!sheet || clearExisting) {
    // Recreate worksheet with proper headers
    return createFreshWorksheet();
  }
  return sheet;
}
```

### 3. Configuration-Driven Processing
**Field Configuration Pattern**:
```javascript
// Centralized configuration drives all processing
const fieldConfig = getFieldConfiguration();
const includedFields = Object.keys(fieldConfig)
  .filter(field => fieldConfig[field].include);
```

## Deployment Architecture

### 1. Google Apps Script Platform
- **Runtime**: V8 JavaScript engine
- **Execution Context**: Google's serverless execution environment
- **Storage**: Integrated with Google Sheets for data persistence
- **Authentication**: Google account-based access control

### 2. SAP Connectivity Requirements
- **Network Access**: HTTPS connectivity to SAP Service Layer
- **Authentication**: SAP B1 user account with appropriate permissions
- **API Version**: SAP Business One Service Layer v1
- **Data Access**: Read permissions on Orders, BusinessPartners, and reference tables

### 3. Security Considerations
- **Credential Storage**: In-code storage (consider external secret management for production)
- **Transport Security**: HTTPS for all API communications
- **Access Control**: Google Apps Script execution permissions
- **Session Management**: Automatic cleanup prevents session leakage

## Extension Points

### 1. Additional Data Sources
- **New Lookup Tables**: Follow existing pattern in `SAPUtils.js`
- **Custom Transformations**: Add to field mapping logic in `Code.js`
- **Additional Endpoints**: Extend SAP integration functions

### 2. Output Formats
- **Additional Sheets**: Modify worksheet creation logic
- **External Systems**: Replace Google Sheets output with other targets
- **Data Validation**: Add validation rules to output processing

### 3. Advanced Filtering
- **Complex Filter Logic**: Extend `getItemCodeFilterList()` for additional criteria
- **Dynamic Filtering**: Add UI elements for runtime filter configuration
- **Multi-Criteria Filters**: Expand beyond item code filtering

## Performance Characteristics

### 1. Scalability Limits
- **Order Volume**: Optimized for daily/weekly batches rather than historical exports
- **API Limits**: SAP Service Layer pagination requires careful management for large datasets
- **Memory Constraints**: Google Apps Script execution time and memory limits apply

### 2. Performance Metrics
- **Typical Performance**: 50-100 orders with line items processed in 30-60 seconds
- **Contact Lookup**: Limited to first 20 orders to manage API load
- **Lookup Tables**: Cached per session for optimal performance

### 3. Optimization Recommendations
- **Date Range Limits**: Use smaller date ranges for large order volumes
- **Selective Field Output**: Disable unnecessary fields to improve processing time
- **Filter Early**: Use Command tab filtering to reduce processing overhead

## Monitoring and Troubleshooting

### 1. Logging Architecture
- **Structured Logging**: Consistent format across all modules
- **Debug Information**: API response codes, timing information, data structure validation
- **Error Tracking**: Comprehensive error context for troubleshooting

### 2. Common Integration Issues
- **Authentication Failures**: SAP credential validation, network connectivity
- **Data Structure Changes**: SAP field name changes, missing lookup tables
- **Performance Degradation**: Large dataset handling, API timeout issues

### 3. Maintenance Considerations
- **SAP Updates**: Monitor for Service Layer API changes
- **Google Platform Changes**: Track Google Apps Script platform updates
- **Configuration Drift**: Regular validation of field mappings and lookups