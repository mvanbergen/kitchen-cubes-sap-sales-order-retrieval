/**
 * Debug function to check what methods are available in SAPAPIFunctionsLibrary
 */
function debugSAPLibrary() {
  try {
    console.log('=== SAP Library Debug Report ===');

    // Check if the library exists
    if (typeof SAPAPIFunctionsLibrary === 'undefined') {
      console.error('❌ SAPAPIFunctionsLibrary is undefined - library may not be loaded');
      SpreadsheetApp.getUi().alert('Library Error', 'SAPAPIFunctionsLibrary is not loaded. Please check your library configuration in appsscript.json', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    console.log('✓ Library object type:', typeof SAPAPIFunctionsLibrary);
    console.log('✓ Library object:', SAPAPIFunctionsLibrary);

    // Get all properties and methods
    const properties = [];
    const methods = [];

    try {
      for (let prop in SAPAPIFunctionsLibrary) {
        const type = typeof SAPAPIFunctionsLibrary[prop];
        if (type === 'function') {
          methods.push(prop);
        } else {
          properties.push(`${prop}: ${type}`);
        }
      }

      // Also try Object.getOwnPropertyNames in case some methods are not enumerable
      const ownProps = Object.getOwnPropertyNames(SAPAPIFunctionsLibrary);
      ownProps.forEach(prop => {
        if (typeof SAPAPIFunctionsLibrary[prop] === 'function' && !methods.includes(prop)) {
          methods.push(prop);
        }
      });

    } catch (enumError) {
      console.log('Error enumerating properties:', enumError.toString());
    }

    console.log(`Found ${methods.length} methods and ${properties.length} properties:`);

    if (methods.length > 0) {
      console.log('📋 Available Methods:');
      methods.forEach(method => {
        console.log(`  - ${method}()`);
      });
    } else {
      console.log('❌ No methods found in library');
    }

    if (properties.length > 0) {
      console.log('📋 Available Properties:');
      properties.forEach(prop => {
        console.log(`  - ${prop}`);
      });
    }

    // Try to access some common method names
    const commonMethods = ['connect', 'authenticate', 'login', 'getSalesOrders', 'getOrders', 'query', 'execute', 'createConnection', 'getConnection'];
    console.log('🔍 Checking for common method names:');
    commonMethods.forEach(method => {
      try {
        if (typeof SAPAPIFunctionsLibrary[method] === 'function') {
          console.log(`  ✓ Found: ${method}()`);
        } else {
          console.log(`  ✗ Not found: ${method}`);
        }
      } catch (accessError) {
        console.log(`  ⚠️  Error accessing ${method}: ${accessError.toString()}`);
      }
    });

    // Show results in UI as well
    const message = `Library Status: ${typeof SAPAPIFunctionsLibrary !== 'undefined' ? 'Loaded' : 'Not Loaded'}\n\nMethods found: ${methods.length}\nMethods: ${methods.join(', ')}\n\nProperties: ${properties.length}`;
    SpreadsheetApp.getUi().alert('SAP Library Debug', message, SpreadsheetApp.getUi().ButtonSet.OK);

  } catch (error) {
    console.error('❌ Error debugging SAP library:', error.toString());
    SpreadsheetApp.getUi().alert('Debug Error', 'Error debugging library: ' + error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

/**
 * Simple test function to verify library access
 */
function testSAPLibraryAccess() {
  try {
    console.log('Testing basic library access...');

    if (typeof SAPAPIFunctionsLibrary === 'undefined') {
      throw new Error('SAPAPIFunctionsLibrary is undefined');
    }

    console.log('Library accessible:', !!SAPAPIFunctionsLibrary);
    console.log('Library type:', typeof SAPAPIFunctionsLibrary);

    // Try to call it directly if it's a function
    if (typeof SAPAPIFunctionsLibrary === 'function') {
      console.log('Library appears to be a function, not an object');
      SpreadsheetApp.getUi().alert('Library Info', 'SAPAPIFunctionsLibrary is a function, not an object. You may need to call it differently.', SpreadsheetApp.getUi().ButtonSet.OK);
    }

    return true;

  } catch (error) {
    console.error('Library access test failed:', error.toString());
    SpreadsheetApp.getUi().alert('Library Test Failed', error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    return false;
  }
}

/**
 * Quick test function - run this first to check your library setup
 */
function quickLibraryTest() {
  try {
    console.log('=== Quick Library Test ===');

    // Step 1: Check if library is loaded
    if (typeof SAPAPIFunctionsLibrary === 'undefined') {
      const message = 'SAPAPIFunctionsLibrary is NOT loaded.\n\nPossible solutions:\n1. Check appsscript.json configuration\n2. Enable the library\n3. Deploy the library\n4. Check library permissions';
      console.error(message);
      SpreadsheetApp.getUi().alert('Library Not Loaded', message, SpreadsheetApp.getUi().ButtonSet.OK);
      return false;
    }

    // Step 2: Check what the library contains
    const libType = typeof SAPAPIFunctionsLibrary;
    console.log('Library type:', libType);

    let methodCount = 0;
    try {
      methodCount = Object.keys(SAPAPIFunctionsLibrary).length;
    } catch (e) {
      console.log('Could not enumerate library properties');
    }

    const message = `✅ SAPAPIFunctionsLibrary is loaded!\n\nType: ${libType}\nProperties/Methods: ${methodCount}\n\nRun debugSAPLibrary() for detailed information.`;
    console.log(message);
    SpreadsheetApp.getUi().alert('Library Status', message, SpreadsheetApp.getUi().ButtonSet.OK);

    return true;

  } catch (error) {
    const errorMessage = 'Error testing library: ' + error.toString();
    console.error(errorMessage);
    SpreadsheetApp.getUi().alert('Library Test Error', errorMessage, SpreadsheetApp.getUi().ButtonSet.OK);
    return false;
  }
}

/**
 * Gets or creates the "Sales Orders" worksheet
 * @param {boolean} forceNew - If true, deletes existing sheet and creates new one
 * @returns {GoogleAppsScript.Spreadsheet.Sheet} The Sales Orders worksheet
 */
function getSalesOrdersWorksheet(forceNew = false) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let worksheet = spreadsheet.getSheetByName('Sales Orders');

  if (forceNew && worksheet) {
    // Delete existing sheet to start fresh
    spreadsheet.deleteSheet(worksheet);
    worksheet = null;
  }

  if (!worksheet) {
    worksheet = spreadsheet.insertSheet('Sales Orders');

    // Set up configured headers with user-friendly names
    const headers = getConfiguredHeaders();

    worksheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    worksheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    worksheet.setFrozenRows(1);
  }

  return worksheet;
}

/**
 * Field configuration for sales orders export
 * Configure which fields to include and their display names
 *
 * Structure:
 * {
 *   'originalFieldName': {
 *     'displayName': 'User Friendly Name',
 *     'include': true/false,
 *     'type': 'order' or 'lineItem' (helps organize),
 *     'description': 'What this field contains'
 *   }
 * }
 */
function getFieldConfiguration() {
  return {
    // Essential Order Fields
    'DocEntry': { displayName: 'Order ID', include: false, type: 'order', description: 'Unique order identifier' },
    'DocNum': { displayName: 'Order Number', include: true, type: 'order', description: 'Order number shown to users' },
    'DocDate': { displayName: 'Order Date', include: true, type: 'order', description: 'Date order was created' },
    'DocDueDate': { displayName: 'Delivery Date', include: true, type: 'order', description: 'Order delivery date' },
    'ReqDate': { displayName: 'Load Date', include: true, type: 'order', description: 'Required/load date' },
    'CardCode': { displayName: 'Customer Code', include: true, type: 'order', description: 'Customer ID' },
    'CardName': { displayName: 'Customer Name', include: true, type: 'order', description: 'Customer display name' },
    'DocTotal': { displayName: 'Order Total', include: true, type: 'order', description: 'Total order amount' },
    'DocCurrency': { displayName: 'Currency', include: true, type: 'order', description: 'Order currency' },
    'Comments': { displayName: 'Order Notes', include: true, type: 'order', description: 'Order comments' },
    'SalesPersonCode': { displayName: 'Salesperson Code', include: false, type: 'order', description: 'Sales person code' },
    'SalesPersonName': { displayName: 'Salesperson', include: true, type: 'order', description: 'Sales person name' },
    'SlpCode': { displayName: 'Sales Employee Code', include: false, type: 'order', description: 'Sales employee code' },
    'SlpName': { displayName: 'Sales Employee', include: false, type: 'order', description: 'Sales employee name' },
    'ShipToCode': { displayName: 'Ship To Addr 1', include: true, type: 'order', description: 'Shipping address line 1' },
    'Address2': { displayName: 'Ship To Addr 2', include: true, type: 'order', description: 'Shipping address line 2' },

    // Essential Line Item Fields
    'LineNum': { displayName: 'Line #', include: true, type: 'lineItem', description: 'Line item number' },
    'ItemCode': { displayName: 'Item Code', include: true, type: 'lineItem', description: 'Product/item code' },
    'ItemDescription': { displayName: 'Item Description', include: true, type: 'lineItem', description: 'Product description' },
    'Quantity': { displayName: 'Quantity', include: true, type: 'lineItem', description: 'Quantity ordered' },
    'Price': { displayName: 'Unit Price', include: true, type: 'lineItem', description: 'Price per unit' },
    'LineTotal': { displayName: 'Line Total', include: true, type: 'lineItem', description: 'Total for this line' },
    'WarehouseCode': { displayName: 'Warehouse', include: false, type: 'lineItem', description: 'Warehouse location' },
    'ShipDate': { displayName: 'Ship Date', include: true, type: 'lineItem', description: 'Planned ship date' },

    // Kitchen Cubes Custom Fields
    'U_CF_Color': { displayName: 'Color Code', include: false, type: 'lineItem', description: 'Cabinet color code' },
    'ColorName': { displayName: 'Color', include: true, type: 'lineItem', description: 'Cabinet color name' },
    'U_CF_Finish': { displayName: 'Finish', include: true, type: 'lineItem', description: 'Cabinet finish' },
    'U_CF_Style': { displayName: 'Style', include: false, type: 'lineItem', description: 'Cabinet style' },
    'U_CF_Category': { displayName: 'Category', include: false, type: 'lineItem', description: 'Product category' },
    'U_CF_Notes': { displayName: 'Item Notes', include: false, type: 'lineItem', description: 'Line item notes' },

    // Optional Order Fields (set include: false for fields you don't want)
    'DocType': { displayName: 'Document Type', include: false, type: 'order', description: 'Type of document' },
    'HandWritten': { displayName: 'Hand Written', include: false, type: 'order', description: 'Hand written flag' },
    'Printed': { displayName: 'Printed', include: false, type: 'order', description: 'Printed status' },
    'Address': { displayName: 'Billing Address', include: false, type: 'order', description: 'Billing address' },
    'NumAtCard': { displayName: 'Customer PO', include: true, type: 'order', description: 'Customer purchase order number' },
    'AttachmentEntry': { displayName: 'Attachment ID', include: false, type: 'order', description: 'Attachment reference' },
    'DocRate': { displayName: 'Exchange Rate', include: false, type: 'order', description: 'Currency exchange rate' },
    'Reference1': { displayName: 'Reference 1', include: false, type: 'order', description: 'Reference field 1' },
    'Reference2': { displayName: 'Reference 2', include: false, type: 'order', description: 'Reference field 2' },
    'JournalMemo': { displayName: 'Journal Memo', include: false, type: 'order', description: 'Journal entry memo' },
    'PaymentGroupCode': { displayName: 'Payment Terms', include: false, type: 'order', description: 'Payment terms code' },
    'DocTime': { displayName: 'Order Time', include: false, type: 'order', description: 'Time order was created' },
    'TransportationCode': { displayName: 'Shipping Method Code', include: false, type: 'order', description: 'Transportation method code' },
    'TransportationName': { displayName: 'Shipping Method', include: true, type: 'order', description: 'Transportation method name' },
    'U_Warehouse_Loc': { displayName: 'Warehouse Location Code', include: false, type: 'order', description: 'Warehouse location code' },
    'WarehouseLocationName': { displayName: 'Warehouse Location', include: true, type: 'order', description: 'Warehouse location name' },
    'ContactFirstName': { displayName: 'Contact First Name', include: true, type: 'order', description: 'Customer contact first name' },
    'ContactLastName': { displayName: 'Contact Last Name', include: true, type: 'order', description: 'Customer contact last name' },
    'ContactFullName': { displayName: 'Contact Full Name', include: true, type: 'order', description: 'Customer contact full name (first + last)' },
    'ContactEmail': { displayName: 'Contact Email', include: true, type: 'order', description: 'Customer contact email' },
    'ContactPhone': { displayName: 'Contact Phone', include: true, type: 'order', description: 'Customer contact phone' },
    'ContactMobilePhone': { displayName: 'Contact Mobile Phone', include: true, type: 'order', description: 'Customer contact mobile phone' },
    'U_DeliveryZone': { displayName: 'Delivery Zone Code', include: false, type: 'order', description: 'Delivery zone code' },
    'DeliveryZoneName': { displayName: 'Delivery Zone', include: true, type: 'order', description: 'Delivery zone name' },
    'Confirmed': { displayName: 'Confirmed', include: false, type: 'order', description: 'Order confirmation status' },
    'Series': { displayName: 'Series', include: false, type: 'order', description: 'Document series' },
    'TaxDate': { displayName: 'Tax Date', include: false, type: 'order', description: 'Date for tax calculation' },
    'CreationDate': { displayName: 'Created Date', include: false, type: 'order', description: 'Record creation date' },
    'UpdateDate': { displayName: 'Updated Date', include: false, type: 'order', description: 'Last update date' },
    'VatSum': { displayName: 'VAT Total', include: false, type: 'order', description: 'Total VAT amount' },
    'DiscountPercent': { displayName: 'Discount %', include: false, type: 'order', description: 'Order discount percentage' },

    // Optional Line Item Fields
    'PriceAfterVAT': { displayName: 'Price After VAT', include: false, type: 'lineItem', description: 'Unit price including VAT' },
    'Currency': { displayName: 'Line Currency', include: false, type: 'lineItem', description: 'Line currency (usually same as order)' },
    'Rate': { displayName: 'Line Rate', include: false, type: 'lineItem', description: 'Line exchange rate' },
    'DiscountPercent': { displayName: 'Line Discount %', include: false, type: 'lineItem', description: 'Line discount percentage' },
    'VendorNum': { displayName: 'Vendor Number', include: false, type: 'lineItem', description: 'Vendor catalog number' },
    'SerialNum': { displayName: 'Serial Number', include: false, type: 'lineItem', description: 'Serial number' },
    'CommissionPercent': { displayName: 'Commission %', include: false, type: 'lineItem', description: 'Sales commission percentage' },
    'AccountCode': { displayName: 'GL Account', include: false, type: 'lineItem', description: 'General ledger account' },
    'SupplierCatNum': { displayName: 'Supplier Catalog #', include: false, type: 'lineItem', description: 'Supplier catalog number' },
    'CostingCode': { displayName: 'Cost Center', include: false, type: 'lineItem', description: 'Cost center code' },
    'ProjectCode': { displayName: 'Project Code', include: false, type: 'lineItem', description: 'Project code' },
    'BarCode': { displayName: 'Barcode', include: false, type: 'lineItem', description: 'Product barcode' },
    'VatGroup': { displayName: 'VAT Group', include: false, type: 'lineItem', description: 'VAT group code' },
    'MeasureUnit': { displayName: 'Unit of Measure', include: false, type: 'lineItem', description: 'Unit of measurement' },
    'TaxCode': { displayName: 'Tax Code', include: false, type: 'lineItem', description: 'Tax code' },
    'TaxLiable': { displayName: 'Taxable', include: false, type: 'lineItem', description: 'Tax liability flag' },
    'PickStatus': { displayName: 'Pick Status', include: false, type: 'lineItem', description: 'Picking status' },
    'PickQuantity': { displayName: 'Picked Quantity', include: false, type: 'lineItem', description: 'Quantity picked' },
    'BackOrder': { displayName: 'Back Order', include: false, type: 'lineItem', description: 'Back order flag' },
    'FreeText': { displayName: 'Free Text', include: false, type: 'lineItem', description: 'Free text field' }
  };
}

/**
 * Gets headers for only the included fields with their display names
 * @returns {Array} Array of display names for included fields
 */
function getConfiguredHeaders() {
  const fieldConfig = getFieldConfiguration();
  const headers = [];

  // Get only fields where include: true, in the order they appear in the config
  Object.keys(fieldConfig).forEach(fieldName => {
    if (fieldConfig[fieldName].include === true) {
      headers.push(fieldConfig[fieldName].displayName);
    }
  });

  console.log(`getConfiguredHeaders: Found ${headers.length} included headers`);
  console.log('Headers:', headers);

  return headers;
}

/**
 * Gets the field names that should be included (for data extraction)
 * @returns {Array} Array of original field names to include
 */
function getIncludedFieldNames() {
  const fieldConfig = getFieldConfiguration();
  const includedFields = Object.keys(fieldConfig).filter(fieldName => fieldConfig[fieldName].include === true);

  console.log(`getIncludedFieldNames: Found ${includedFields.length} included fields`);
  console.log('Field names:', includedFields);

  return includedFields;
}

/**
 * Writes sales order data with line items as separate rows to the worksheet using field configuration
 * @param {Object[]|Object} salesOrdersData - Array of sales order objects or response object with lookup data
 * @param {boolean} clearExisting - Whether to clear existing data (default: false)
 */
function writeSalesOrdersToWorksheet(salesOrdersData, clearExisting = false) {
  const worksheet = getSalesOrdersWorksheet(clearExisting);

  // Note: If clearExisting = true, the worksheet was already recreated fresh in getSalesOrdersWorksheet()

  // Get filter lists from Command tab
  const itemCodeFilterList = getItemCodeFilterList();
  const shippingMethodFilterList = getShippingMethodFilterList();

  // Handle both old format (array) and new format (object with lookup data)
  let salesOrders = [];
  let shippingMethodsLookup = {};
  let colorLookup = {};
  let warehouseLocationsLookup = {};
  let contactsLookup = {};
  let deliveryZonesLookup = {};
  let salesPeopleLookup = {};

  if (Array.isArray(salesOrdersData)) {
    // Old format - just an array of orders
    salesOrders = salesOrdersData;
  } else if (salesOrdersData && salesOrdersData.orders) {
    // New format - object with orders and lookup data
    salesOrders = salesOrdersData.orders;
    shippingMethodsLookup = salesOrdersData.shippingMethodsLookup || {};
    colorLookup = salesOrdersData.colorLookup || {};
    warehouseLocationsLookup = salesOrdersData.warehouseLocationsLookup || {};
    contactsLookup = salesOrdersData.contactsLookup || {};
    deliveryZonesLookup = salesOrdersData.deliveryZonesLookup || {};
    salesPeopleLookup = salesOrdersData.salesPeopleLookup || {};
  } else {
    salesOrders = [];
  }

  if (salesOrders.length === 0) {
    console.log('No sales orders to write to worksheet');
    return;
  }

  // Get the list of fields to include
  const includedFields = getIncludedFieldNames();
  const dataRows = [];

  salesOrders.forEach(order => {
    // Check if order should be filtered out by shipping method
    const transportationCode = order.TransportationCode || '';
    const transportationName = shippingMethodsLookup[transportationCode] || transportationCode || '';

    const shouldExcludeByShippingMethod = shippingMethodFilterList.includes(transportationName);
    if (shouldExcludeByShippingMethod) {
      console.log(`Filtering out order ${order.DocNum} due to shipping method: ${transportationName}`);
      return; // Skip this entire order
    }

    // Check if order has line items
    if (order.DocumentLines && order.DocumentLines.length > 0) {
      // Filter out line items that match the exclusion list
      const filteredLineItems = order.DocumentLines.filter(lineItem => {
        const itemCode = lineItem.ItemCode || '';
        const shouldExclude = itemCodeFilterList.includes(itemCode);
        if (shouldExclude) {
          console.log(`Filtering out line item with ItemCode: ${itemCode}`);
        }
        return !shouldExclude;
      });

      // Skip orders that have no line items left after filtering
      if (filteredLineItems.length === 0) {
        console.log(`Order ${order.DocNum} has no line items left after filtering, skipping`);
        return;
      }

      // Create a row for each remaining line item
      filteredLineItems.forEach(lineItem => {
        const row = [];

        // Extract data for each configured field
        includedFields.forEach(fieldName => {
          let value = '';

          // Handle special lookup fields
          if (fieldName === 'TransportationName') {
            // Use shipping method lookup to get descriptive name
            const transportationCode = order.TransportationCode || '';
            value = shippingMethodsLookup[transportationCode] || transportationCode || '';
          } else if (fieldName === 'ColorName') {
            // Use color lookup to get descriptive name
            const colorCode = lineItem.U_CF_Color || order.U_CF_Color || '';
            value = colorLookup[colorCode] || colorCode || '';
          } else if (fieldName === 'WarehouseLocationName') {
            // Use warehouse location lookup to get descriptive name
            const warehouseCode = order.U_Warehouse_Loc || '';
            value = warehouseLocationsLookup[warehouseCode] || warehouseCode || '';
          } else if (fieldName === 'ContactName') {
            // Use contact lookup to get descriptive name using ContactPersonCode
            const contactPersonCode = String(order.ContactPersonCode || '');
            console.log(`Looking up ContactPersonCode: "${contactPersonCode}" for order ${order.DocNum}`);
            console.log(`ContactPersonCode type:`, typeof contactPersonCode);
            console.log(`Available contact lookup keys:`, Object.keys(contactsLookup));
            console.log(`ContactsLookup size:`, Object.keys(contactsLookup).length);

            // Try both string and number versions
            let contactInfo = contactsLookup[contactPersonCode] || contactsLookup[String(contactPersonCode)];
            console.log(`Contact info found for "${contactPersonCode}":`, contactInfo);

            if (!contactInfo && contactPersonCode) {
              console.log(`No match found for ContactPersonCode "${contactPersonCode}"`);
              console.log(`Trying alternate key formats...`);
              // Try without quotes, as number, etc.
              contactInfo = contactsLookup[Number(contactPersonCode)] || contactsLookup[contactPersonCode.toString()];
              if (contactInfo) {
                console.log(`Found contact info with alternate key format:`, contactInfo);
              }
            }
            value = contactInfo ? contactInfo.name : (contactPersonCode || '');
          } else if (fieldName === 'ContactFirstName') {
            // Use contact lookup to get first name using DocEntry
            const docEntry = String(order.DocEntry || '');
            let contactInfo = contactsLookup[docEntry];
            value = contactInfo ? contactInfo.firstName : '';
          } else if (fieldName === 'ContactLastName') {
            // Use contact lookup to get last name using DocEntry
            const docEntry = String(order.DocEntry || '');
            let contactInfo = contactsLookup[docEntry];
            value = contactInfo ? contactInfo.lastName : '';
          } else if (fieldName === 'ContactFullName') {
            // Use contact lookup to get full name (first + last) using DocEntry
            const docEntry = String(order.DocEntry || '');
            let contactInfo = contactsLookup[docEntry];
            if (contactInfo && (contactInfo.firstName || contactInfo.lastName)) {
              value = `${contactInfo.firstName || ''} ${contactInfo.lastName || ''}`.trim();
            } else {
              value = '';
            }
          } else if (fieldName === 'ContactEmail') {
            // Use contact lookup to get email using DocEntry
            const docEntry = String(order.DocEntry || '');
            let contactInfo = contactsLookup[docEntry];
            value = contactInfo ? contactInfo.email : '';
          } else if (fieldName === 'ContactPhone') {
            // Use contact lookup to get phone using DocEntry
            const docEntry = String(order.DocEntry || '');
            let contactInfo = contactsLookup[docEntry];
            value = contactInfo ? contactInfo.phone : '';
          } else if (fieldName === 'ContactMobilePhone') {
            // Use contact lookup to get mobile phone using DocEntry
            const docEntry = String(order.DocEntry || '');
            let contactInfo = contactsLookup[docEntry];
            value = contactInfo ? contactInfo.mobilePhone : '';
          } else if (fieldName === 'DeliveryZoneName') {
            // Use delivery zone lookup to get descriptive name
            const deliveryZoneCode = order.U_DeliveryZone || '';
            value = deliveryZonesLookup[deliveryZoneCode] || deliveryZoneCode || '';
            // Only log when there's actually a code but no mapping found
            if (!deliveryZonesLookup[deliveryZoneCode] && deliveryZoneCode && deliveryZoneCode.trim() !== '') {
              console.log(`No delivery zone name found for code "${deliveryZoneCode}"`);
            }
          } else if (fieldName === 'SalesPersonName') {
            // Use salesperson lookup to get descriptive name
            const salesPersonCode = order.SalesPersonCode || order.SlpCode || '';
            value = salesPeopleLookup[salesPersonCode] || salesPersonCode || '';
          } else if (fieldName === 'SlpName') {
            // Use salesperson lookup to get descriptive name for SlpCode
            const slpCode = order.SlpCode || '';
            value = salesPeopleLookup[slpCode] || slpCode || '';
          } else {
            // Standard field extraction - try lineItem first, then order, then empty
            if (lineItem.hasOwnProperty(fieldName)) {
              value = lineItem[fieldName] || '';
            } else if (order.hasOwnProperty(fieldName)) {
              value = order[fieldName] || '';
            }

            // Special handling for date fields
            if ((fieldName === 'ReqDate' || fieldName === 'DocDate' || fieldName === 'DocDueDate') && value) {
              try {
                // SAP B1 Service Layer typically returns dates in ISO format or as date strings
                const date = new Date(value);
                if (!isNaN(date.getTime())) {
                  // Format as MM/DD/YYYY for display
                  value = Utilities.formatDate(date, Session.getScriptTimeZone(), 'MM/dd/yyyy');
                } else {
                  console.log(`Invalid date format for ${fieldName}: "${value}"`);
                }
              } catch (dateError) {
                console.log(`Error formatting date for ${fieldName}: "${value}" - ${dateError.toString()}`);
              }
            }
          }

          row.push(value);
        });

        dataRows.push(row);
      });
    } else {
      // If no line items, create one row with just order data
      const row = [];

      includedFields.forEach(fieldName => {
        let value = '';

        // Handle special lookup fields
        if (fieldName === 'TransportationName') {
          // Use shipping method lookup to get descriptive name
          const transportationCode = order.TransportationCode || '';
          value = shippingMethodsLookup[transportationCode] || transportationCode || '';
        } else if (fieldName === 'ColorName') {
          // Use color lookup to get descriptive name
          const colorCode = order.U_CF_Color || '';
          value = colorLookup[colorCode] || colorCode || '';
        } else if (fieldName === 'WarehouseLocationName') {
          // Use warehouse location lookup to get descriptive name
          const warehouseCode = order.U_Warehouse_Loc || '';
          value = warehouseLocationsLookup[warehouseCode] || warehouseCode || '';
        } else if (fieldName === 'ContactName') {
          // Use contact lookup to get descriptive name using ContactPersonCode
          const contactPersonCode = order.ContactPersonCode || '';
          const contactInfo = contactsLookup[contactPersonCode];
          value = contactInfo ? contactInfo.name : (contactPersonCode || '');
        } else if (fieldName === 'ContactFirstName') {
          // Use contact lookup to get first name using DocEntry
          const docEntry = String(order.DocEntry || '');
          let contactInfo = contactsLookup[docEntry];
          value = contactInfo ? contactInfo.firstName : '';
        } else if (fieldName === 'ContactLastName') {
          // Use contact lookup to get last name using DocEntry
          const docEntry = String(order.DocEntry || '');
          let contactInfo = contactsLookup[docEntry];
          value = contactInfo ? contactInfo.lastName : '';
        } else if (fieldName === 'ContactFullName') {
          // Use contact lookup to get full name (first + last) using DocEntry
          const docEntry = String(order.DocEntry || '');
          let contactInfo = contactsLookup[docEntry];
          if (contactInfo && (contactInfo.firstName || contactInfo.lastName)) {
            value = `${contactInfo.firstName || ''} ${contactInfo.lastName || ''}`.trim();
          } else {
            value = '';
          }
        } else if (fieldName === 'ContactEmail') {
          // Use contact lookup to get email using DocEntry
          const docEntry = String(order.DocEntry || '');
          let contactInfo = contactsLookup[docEntry];
          value = contactInfo ? contactInfo.email : '';
        } else if (fieldName === 'ContactPhone') {
          // Use contact lookup to get phone using DocEntry
          const docEntry = String(order.DocEntry || '');
          let contactInfo = contactsLookup[docEntry];
          value = contactInfo ? contactInfo.phone : '';
        } else if (fieldName === 'ContactMobilePhone') {
          // Use contact lookup to get mobile phone using DocEntry
          const docEntry = String(order.DocEntry || '');
          let contactInfo = contactsLookup[docEntry];
          value = contactInfo ? contactInfo.mobilePhone : '';
        } else if (fieldName === 'DeliveryZoneName') {
          // Use delivery zone lookup to get descriptive name
          const deliveryZoneCode = order.U_DeliveryZone || '';
          value = deliveryZonesLookup[deliveryZoneCode] || deliveryZoneCode || '';
        } else if (fieldName === 'SalesPersonName') {
          // Use salesperson lookup to get descriptive name
          const salesPersonCode = order.SalesPersonCode || order.SlpCode || '';
          value = salesPeopleLookup[salesPersonCode] || salesPersonCode || '';
        } else if (fieldName === 'SlpName') {
          // Use salesperson lookup to get descriptive name for SlpCode
          const slpCode = order.SlpCode || '';
          value = salesPeopleLookup[slpCode] || slpCode || '';
        } else {
          // Standard field extraction
          value = order[fieldName] || '';

          // Special handling for date fields
          if ((fieldName === 'ReqDate' || fieldName === 'DocDate' || fieldName === 'DocDueDate') && value) {
            try {
              // SAP B1 Service Layer typically returns dates in ISO format or as date strings
              const date = new Date(value);
              if (!isNaN(date.getTime())) {
                // Format as MM/DD/YYYY for display
                value = Utilities.formatDate(date, Session.getScriptTimeZone(), 'MM/dd/yyyy');
              } else {
                console.log(`Invalid date format for ${fieldName}: "${value}"`);
              }
            } catch (dateError) {
              console.log(`Error formatting date for ${fieldName}: "${value}" - ${dateError.toString()}`);
            }
          }
        }

        row.push(value);
      });

      dataRows.push(row);
    }
  });

  if (dataRows.length === 0) {
    console.log('No data rows to write');
    return;
  }

  // Write data starting from row 2 (after headers)
  const startRow = clearExisting ? 2 : worksheet.getLastRow() + 1;
  worksheet.getRange(startRow, 1, dataRows.length, dataRows[0].length).setValues(dataRows);

  // Auto-resize columns
  worksheet.autoResizeColumns(1, dataRows[0].length);

  console.log(`Wrote ${dataRows.length} data rows (line items) to worksheet starting at row ${startRow}`);
}

/**
 * Get the list of item codes to filter out from the Command tab
 * Reads from cell B5 down until a blank cell is encountered
 * @returns {Array} Array of item codes to exclude from results
 */
function getItemCodeFilterList() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const commandSheet = spreadsheet.getSheetByName('Command');

    if (!commandSheet) {
      console.log('Command sheet not found, no filtering will be applied');
      return [];
    }

    const filterList = [];
    let row = 5; // Starting at B5

    while (true) {
      const cellValue = commandSheet.getRange(row, 2).getValue(); // Column B

      if (!cellValue || cellValue.toString().trim() === '') {
        break; // Stop when we hit a blank cell
      }

      filterList.push(cellValue.toString().trim());
      row++;

      // Safety check to prevent infinite loop
      if (row > 1000) {
        console.log('Reached row 1000, stopping filter list read');
        break;
      }
    }

    console.log(`Loaded ${filterList.length} item codes to filter out:`, filterList);
    return filterList;

  } catch (error) {
    console.log('Error reading item code filter list:', error.toString());
    return [];
  }
}

/**
 * Get the list of shipping methods to filter out from the Command tab
 * Reads from cell E5 down to E25
 * @returns {Array} Array of shipping method names to exclude from results
 */
function getShippingMethodFilterList() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const commandSheet = spreadsheet.getSheetByName('Command');

    if (!commandSheet) {
      console.log('Command sheet not found, no shipping method filtering will be applied');
      return [];
    }

    const filterList = [];

    // Read from E5 to E25
    for (let row = 5; row <= 25; row++) {
      const cellValue = commandSheet.getRange(row, 5).getValue(); // Column E

      if (cellValue && cellValue.toString().trim() !== '') {
        filterList.push(cellValue.toString().trim());
      }
    }

    console.log(`Loaded ${filterList.length} shipping methods to filter out:`, filterList);
    return filterList;

  } catch (error) {
    console.log('Error reading shipping method filter list:', error.toString());
    return [];
  }
}

/**
 * Helper function to show field configuration - useful for debugging what fields are included
 */
function showFieldConfiguration() {
  const fieldConfig = getFieldConfiguration();

  console.log('=== FIELD CONFIGURATION REPORT ===');
  console.log('Fields that WILL BE INCLUDED in export:');

  const orderFields = [];
  const lineItemFields = [];

  Object.keys(fieldConfig).forEach(fieldName => {
    if (fieldConfig[fieldName].include) {
      const config = fieldConfig[fieldName];
      const fieldInfo = `${fieldName} → "${config.displayName}" (${config.description})`;

      if (config.type === 'order') {
        orderFields.push(fieldInfo);
      } else {
        lineItemFields.push(fieldInfo);
      }
    }
  });

  console.log('\nORDER FIELDS:');
  orderFields.forEach(field => console.log(`  • ${field}`));

  console.log('\nLINE ITEM FIELDS:');
  lineItemFields.forEach(field => console.log(`  • ${field}`));

  console.log('\n=== EXCLUDED FIELDS ===');
  Object.keys(fieldConfig).forEach(fieldName => {
    if (!fieldConfig[fieldName].include) {
      const config = fieldConfig[fieldName];
      console.log(`  • ${fieldName} → "${config.displayName}" (${config.description})`);
    }
  });

  const includedCount = Object.keys(fieldConfig).filter(f => fieldConfig[f].include).length;
  const excludedCount = Object.keys(fieldConfig).filter(f => !fieldConfig[f].include).length;

  console.log(`\nSUMMARY: ${includedCount} fields included, ${excludedCount} fields excluded`);

  SpreadsheetApp.getUi().alert(
    'Field Configuration',
    `Configuration loaded successfully!\n\n${includedCount} fields will be included in export\n${excludedCount} fields will be excluded\n\nCheck execution log for detailed field list.`,
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * Helper function to enable/disable specific fields
 * @param {string} fieldName - Name of the field to modify
 * @param {boolean} include - Whether to include this field
 * @param {string} displayName - Optional: new display name
 */
function updateFieldConfiguration(fieldName, include, displayName = null) {
  // Note: This is a template function - in practice you'd want to store
  // configuration in PropertiesService or a separate config sheet

  console.log(`Field update request: ${fieldName} → include: ${include}${displayName ? `, displayName: "${displayName}"` : ''}`);
  console.log('To update field configuration, modify the getFieldConfiguration() function directly.');

  SpreadsheetApp.getUi().alert(
    'Field Configuration Update',
    `To update field "${fieldName}":\n\n1. Open Code.js\n2. Find getFieldConfiguration() function\n3. Update the entry for "${fieldName}"\n4. Set include: ${include}${displayName ? `\n5. Set displayName: "${displayName}"` : ''}`,
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * Retrieves all sales orders from SAP for a given date and writes them to the worksheet
 * @param {string|Date} targetDate - The date to retrieve orders for (YYYY-MM-DD format or Date object)
 * @param {boolean} clearExisting - Whether to clear existing data in worksheet (default: false)
 * @returns {Object[]} Array of sales order objects
 */
function getSalesOrdersByDate(targetDate, clearExisting = false) {
  try {
    // Convert input date to proper format if needed
    let formattedDate;
    if (targetDate instanceof Date) {
      formattedDate = Utilities.formatDate(targetDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else if (typeof targetDate === 'string') {
      formattedDate = targetDate;
    } else {
      throw new Error('Invalid date format. Please provide date as string (YYYY-MM-DD) or Date object.');
    }

    // Use the actual SAP library function
    let sapResponse = {};
    try {
      console.log(`Retrieving SAP orders for date: ${formattedDate}`);
      console.log(`About to call retrieveSalesOrdersForDate with: ${formattedDate}`);

      // Use the main function from the SAP utils
      console.log('=== CALLING retrieveSalesOrdersForDate ===');
      sapResponse = retrieveSalesOrdersForDate(formattedDate);
      console.log('=== RETURNED FROM retrieveSalesOrdersForDate ===');

      console.log(`SAP Response received:`, sapResponse);

      console.log(`Retrieved ${sapResponse.orders ? sapResponse.orders.length : 0} orders from SAP`);
    } catch (sapError) {
      throw new Error(`SAP Error: ${sapError.toString()}`);
    }

    // Write to worksheet - pass full SAP response with lookup data
    writeSalesOrdersToWorksheet(sapResponse, clearExisting);

    // Log the results
    console.log(`Retrieved ${sapResponse.orders ? sapResponse.orders.length : 0} sales orders for date: ${formattedDate}`);

    return sapResponse.orders || [];

  } catch (error) {
    console.error('Error retrieving sales orders:', error.toString());
    throw error;
  }
}

/**
 * Example usage function to test the sales order retrieval
 */
function testSalesOrderRetrieval() {
  try {
    // Get today's date
    const today = new Date();

    // Retrieve sales orders for today
    const orders = getSalesOrdersByDate(today);

    // Log the results
    console.log('Sales Orders:', orders);

    // You can also retrieve for a specific date
    const specificDate = '2024-01-15';
    const specificOrders = getSalesOrdersByDate(specificDate);
    console.log(`Orders for ${specificDate}:`, specificOrders);

  } catch (error) {
    console.error('Test failed:', error.toString());
  }
}

/**
 * Retrieves sales orders for a date range and writes them to the worksheet
 * @param {string|Date} startDate - Start date for the range
 * @param {string|Date} endDate - End date for the range
 * @param {boolean} clearExisting - Whether to clear existing data in worksheet (default: false)
 * @returns {Object[]} Array of sales order objects
 */
function getSalesOrdersByDateRange(startDate, endDate, clearExisting = false) {
  try {
    // Format dates
    let formattedStartDate, formattedEndDate;

    if (startDate instanceof Date) {
      formattedStartDate = Utilities.formatDate(startDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      formattedStartDate = startDate;
    }

    if (endDate instanceof Date) {
      formattedEndDate = Utilities.formatDate(endDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      formattedEndDate = endDate;
    }

    // Use the SAP library to get orders for date range
    let allSalesOrders = [];

    try {
      console.log(`Retrieving SAP orders from ${formattedStartDate} to ${formattedEndDate}`);

      // Since the SAP library gets orders by single date, we need to iterate through the date range
      const startDateObj = new Date(formattedStartDate);
      const endDateObj = new Date(formattedEndDate);

      // Authenticate once and reuse the session for efficiency
      const sessionCookie = authenticateWithSAP();

      try {
        // Loop through each date in the range
        for (let currentDate = new Date(startDateObj); currentDate <= endDateObj; currentDate.setDate(currentDate.getDate() + 1)) {
          const dateStr = formatDateForSAP(currentDate);
          console.log(`Fetching orders for ${dateStr}`);

          // Get orders for this specific date using the session
          const dayOrders = getSalesOrdersByDate(sessionCookie, dateStr);
          allSalesOrders = allSalesOrders.concat(dayOrders);
        }
      } finally {
        // Clean up the session
        logout(sessionCookie);
      }

      console.log(`Retrieved total of ${allSalesOrders.length} orders for date range`);

    } catch (sapError) {
      throw new Error(`SAP Error: ${sapError.toString()}`);
    }

    // Write to worksheet
    writeSalesOrdersToWorksheet(allSalesOrders, clearExisting);

    console.log(`Retrieved ${allSalesOrders.length} sales orders for date range: ${formattedStartDate} to ${formattedEndDate}`);

    return allSalesOrders;

  } catch (error) {
    console.error('Error retrieving sales orders by date range:', error.toString());
    throw error;
  }
}

/**
 * Clears all data from the Sales Orders worksheet except headers
 */
function clearSalesOrdersWorksheet() {
  const worksheet = getSalesOrdersWorksheet();
  const lastRow = worksheet.getLastRow();

  if (lastRow > 1) {
    worksheet.getRange(2, 1, lastRow - 1, worksheet.getLastColumn()).clear();
    console.log('Sales Orders worksheet cleared');
  } else {
    console.log('Sales Orders worksheet is already empty');
  }
}

/**
 * Formats the Sales Orders worksheet for better readability
 */
function formatSalesOrdersWorksheet() {
  const worksheet = getSalesOrdersWorksheet();
  const lastRow = worksheet.getLastRow();
  const lastColumn = worksheet.getLastColumn();

  if (lastRow > 1) {
    // Format currency columns (assuming columns 5 = Total Amount)
    const currencyRange = worksheet.getRange(2, 5, lastRow - 1, 1);
    currencyRange.setNumberFormat('$#,##0.00');

    // Format date columns (assuming columns 3 and 4 are dates)
    const dateRange1 = worksheet.getRange(2, 3, lastRow - 1, 1);
    const dateRange2 = worksheet.getRange(2, 4, lastRow - 1, 1);
    dateRange1.setNumberFormat('MM/dd/yyyy');
    dateRange2.setNumberFormat('MM/dd/yyyy');

    // Add alternating row colors
    const dataRange = worksheet.getRange(2, 1, lastRow - 1, lastColumn);
    dataRange.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY);

    // Center align certain columns
    const centerColumns = worksheet.getRange(2, 7, lastRow - 1, 1); // Status column
    centerColumns.setHorizontalAlignment('center');

    console.log('Sales Orders worksheet formatted successfully');
  }
}

/**
 * Creates a summary of sales orders in the worksheet
 * @returns {Object} Summary statistics
 */
function getSalesOrdersSummary() {
  const worksheet = getSalesOrdersWorksheet();
  const lastRow = worksheet.getLastRow();

  if (lastRow <= 1) {
    return {
      totalOrders: 0,
      totalValue: 0,
      currencies: [],
      ordersByStatus: {}
    };
  }

  // Get all data
  const dataRange = worksheet.getRange(2, 1, lastRow - 1, worksheet.getLastColumn());
  const data = dataRange.getValues();

  const summary = {
    totalOrders: data.length,
    totalValue: 0,
    currencies: new Set(),
    ordersByStatus: {}
  };

  data.forEach(row => {
    const amount = parseFloat(row[4]) || 0; // Total Amount column
    const currency = row[5] || 'Unknown'; // Currency column
    const status = row[6] || 'Unknown'; // Status column

    summary.totalValue += amount;
    summary.currencies.add(currency);

    if (summary.ordersByStatus[status]) {
      summary.ordersByStatus[status]++;
    } else {
      summary.ordersByStatus[status] = 1;
    }
  });

  summary.currencies = Array.from(summary.currencies);

  console.log('Sales Orders Summary:', summary);
  return summary;
}

/**
 * Main function to retrieve today's sales orders and prepare the worksheet
 */
function refreshTodaysSalesOrders() {
  try {
    console.log('Refreshing today\'s sales orders...');

    // Clear existing data and get today's orders
    const today = new Date();
    getSalesOrdersByDate(today, true); // true = clear existing data

    // Format the worksheet
    formatSalesOrdersWorksheet();

    // Get and display summary
    const summary = getSalesOrdersSummary();

    console.log('Today\'s sales orders refreshed successfully');
    console.log(`Total Orders: ${summary.totalOrders}`);
    console.log(`Total Value: ${summary.totalValue}`);

    return summary;

  } catch (error) {
    console.error('Error refreshing today\'s sales orders:', error.toString());
    throw error;
  }
}

/**
 * Button function to retrieve sales orders for the date entered in cell B2
 * This function can be assigned to a button on the worksheet
 */
function getSalesOrdersFromB2() {
  console.log('=== getSalesOrdersFromB2 CALLED ===');
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const activeSheet = spreadsheet.getActiveSheet();

    // Get the date from cell B2
    const dateCell = activeSheet.getRange('B2');
    const dateValue = dateCell.getValue();

    if (!dateValue) {
      SpreadsheetApp.getUi().alert('Error', 'Please enter a date in cell B2', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Validate that it's a date
    if (!(dateValue instanceof Date) && isNaN(Date.parse(dateValue))) {
      SpreadsheetApp.getUi().alert('Error', 'Please enter a valid date in cell B2', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Convert to Date object if it's a string
    const targetDate = dateValue instanceof Date ? dateValue : new Date(dateValue);

    // Remove loading dialog - just log progress
    console.log('Retrieving sales orders for ' + Utilities.formatDate(targetDate, Session.getScriptTimeZone(), 'MM/dd/yyyy'));

    // Get sales orders for the specified date (clear existing data)
    getSalesOrdersByDate(targetDate, true);

    // Format the worksheet
    formatSalesOrdersWorksheet();

    // Get summary
    const summary = getSalesOrdersSummary();

    // Log completion instead of showing dialog
    console.log(`Successfully retrieved ${summary.totalOrders} sales orders for ${Utilities.formatDate(targetDate, Session.getScriptTimeZone(), 'MM/dd/yyyy')} - Total Value: $${summary.totalValue.toFixed(2)}`);

    return summary;

  } catch (error) {
    console.error('Error in getSalesOrdersFromB2:', error.toString());
    SpreadsheetApp.getUi().alert('Error', 'Failed to retrieve sales orders: ' + error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

/**
 * Button function to retrieve sales orders for a date range using B2 (start) and B3 (end)
 * This function can be assigned to a button on the worksheet
 */
function getSalesOrdersFromB2ToB3() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const activeSheet = spreadsheet.getActiveSheet();

    // Get the dates from cells B2 and B3
    const startDateCell = activeSheet.getRange('B2');
    const endDateCell = activeSheet.getRange('B3');
    const startDateValue = startDateCell.getValue();
    const endDateValue = endDateCell.getValue();

    if (!startDateValue || !endDateValue) {
      SpreadsheetApp.getUi().alert('Error', 'Please enter dates in both cells B2 (start date) and B3 (end date)', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Validate dates
    if ((!(startDateValue instanceof Date) && isNaN(Date.parse(startDateValue))) ||
        (!(endDateValue instanceof Date) && isNaN(Date.parse(endDateValue)))) {
      SpreadsheetApp.getUi().alert('Error', 'Please enter valid dates in cells B2 and B3', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Convert to Date objects if needed
    const startDate = startDateValue instanceof Date ? startDateValue : new Date(startDateValue);
    const endDate = endDateValue instanceof Date ? endDateValue : new Date(endDateValue);

    // Validate date range
    if (startDate > endDate) {
      SpreadsheetApp.getUi().alert('Error', 'Start date (B2) must be before or equal to end date (B3)', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Show loading message
    const startStr = Utilities.formatDate(startDate, Session.getScriptTimeZone(), 'MM/dd/yyyy');
    const endStr = Utilities.formatDate(endDate, Session.getScriptTimeZone(), 'MM/dd/yyyy');
    console.log(`Retrieving sales orders from ${startStr} to ${endStr}...`);

    // Get sales orders for the date range (clear existing data)
    getSalesOrdersByDateRange(startDate, endDate, true);

    // Format the worksheet
    formatSalesOrdersWorksheet();

    // Get summary
    const summary = getSalesOrdersSummary();

    // Log completion instead of showing dialog
    console.log(`Successfully retrieved ${summary.totalOrders} sales orders from ${startStr} to ${endStr} - Total Value: $${summary.totalValue.toFixed(2)}`);

    return summary;

  } catch (error) {
    console.error('Error in getSalesOrdersFromB2ToB3:', error.toString());
    SpreadsheetApp.getUi().alert('Error', 'Failed to retrieve sales orders: ' + error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

/**
 * Button function to retrieve sales orders by delivery date range using B1 (start) and C1 (end)
 * This function can be assigned to a button on the worksheet
 */
function getSalesOrdersByDeliveryDateRange() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const activeSheet = spreadsheet.getActiveSheet();

    // Get the delivery dates from cells B1 and C1
    const startDateCell = activeSheet.getRange('B1');
    const endDateCell = activeSheet.getRange('C1');
    const startDateValue = startDateCell.getValue();
    const endDateValue = endDateCell.getValue();

    if (!startDateValue || !endDateValue) {
      SpreadsheetApp.getUi().alert('Error', 'Please enter delivery dates in both cells B1 (start date) and C1 (end date)', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Validate dates
    if ((!(startDateValue instanceof Date) && isNaN(Date.parse(startDateValue))) ||
        (!(endDateValue instanceof Date) && isNaN(Date.parse(endDateValue)))) {
      SpreadsheetApp.getUi().alert('Error', 'Please enter valid dates in cells B1 and C1', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Convert to Date objects if needed
    const startDate = startDateValue instanceof Date ? startDateValue : new Date(startDateValue);
    const endDate = endDateValue instanceof Date ? endDateValue : new Date(endDateValue);

    // Validate date range
    if (startDate > endDate) {
      SpreadsheetApp.getUi().alert('Error', 'Start delivery date (B1) must be before or equal to end delivery date (C1)', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }

    // Format dates for SAP API (YYYY-MM-DD)
    const formattedStartDate = Utilities.formatDate(startDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const formattedEndDate = Utilities.formatDate(endDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');

    // Show loading message
    const startStr = Utilities.formatDate(startDate, Session.getScriptTimeZone(), 'MM/dd/yyyy');
    const endStr = Utilities.formatDate(endDate, Session.getScriptTimeZone(), 'MM/dd/yyyy');
    console.log(`Retrieving sales orders with delivery dates from ${startStr} to ${endStr}...`);

    // Use the SAP library function to get orders by delivery date range
    let sapResponse = {};
    try {
      console.log(`Calling getOrdersByDeliveryDateRange with dates: ${formattedStartDate} to ${formattedEndDate}`);
      sapResponse = getOrdersByDeliveryDateRange(formattedStartDate, formattedEndDate);
      console.log(`Retrieved ${sapResponse.orders ? sapResponse.orders.length : 0} orders from SAP`);
    } catch (sapError) {
      throw new Error(`SAP Error: ${sapError.toString()}`);
    }

    // Write to worksheet - pass full SAP response with lookup data (clear existing data)
    writeSalesOrdersToWorksheet(sapResponse, true);

    // Format the worksheet
    formatSalesOrdersWorksheet();

    // Get summary
    const summary = getSalesOrdersSummary();

    // Log completion
    console.log(`Successfully retrieved ${summary.totalOrders} sales orders with delivery dates from ${startStr} to ${endStr} - Total Value: $${summary.totalValue.toFixed(2)}`);

    return summary;

  } catch (error) {
    console.error('Error in getSalesOrdersByDeliveryDateRange:', error.toString());
    SpreadsheetApp.getUi().alert('Error', 'Failed to retrieve sales orders by delivery date: ' + error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

// ============================================================================
// CUSTOMER TICKLER FUNCTIONS
// ============================================================================

/**
 * Gets or creates the "Customer Tickler" worksheet
 * @param {boolean} forceNew - If true, deletes existing sheet and creates new one
 * @returns {GoogleAppsScript.Spreadsheet.Sheet} The Customer Tickler worksheet
 */
function getCustomerTicklerWorksheet(forceNew = false) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let worksheet = spreadsheet.getSheetByName('Customer Tickler');

  if (forceNew && worksheet) {
    // Delete existing sheet to start fresh
    spreadsheet.deleteSheet(worksheet);
    worksheet = null;
  }

  if (!worksheet) {
    worksheet = spreadsheet.insertSheet('Customer Tickler');

    // Set up headers
    const headers = getCustomerTicklerHeaders();

    worksheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    worksheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    worksheet.setFrozenRows(1);
  }

  return worksheet;
}

/**
 * Gets headers for the Customer Tickler worksheet
 * @returns {Array} Array of header names
 */
function getCustomerTicklerHeaders() {
  return [
    'Business Partner Name',
    'Business Partner ID',
    'Customer Group',
    'Customer Name',
    'Last Order Date',
    'Last Order Amount',
    'Sales Last 2 Years',
    'Sales Last 3 Years',
    'Lifetime Sales',
    'Days Since Last Order'
  ];
}

/**
 * Retrieves business partners who haven't placed orders in the specified number of months
 * Only includes business partners in the "Management Group" customer group
 * @param {number} monthsThreshold - Number of months without orders (default: 3)
 * @param {boolean} clearExisting - Whether to clear existing data in worksheet (default: false)
 * @returns {Object[]} Array of customer tickler objects
 */
function getCustomerTicklerData(monthsThreshold = 3, clearExisting = false) {
  try {
    console.log(`Retrieving customer tickler data for business partners without orders in ${monthsThreshold} months...`);

    // Calculate the cutoff date (monthsThreshold months ago)
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - monthsThreshold);
    const formattedCutoffDate = Utilities.formatDate(cutoffDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');

    // Calculate date for 2 years of sales data
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const formattedTwoYearsAgo = Utilities.formatDate(twoYearsAgo, Session.getScriptTimeZone(), 'yyyy-MM-dd');

    console.log(`Cutoff date for inactive customers: ${formattedCutoffDate}`);
    console.log(`Sales data period: ${formattedTwoYearsAgo} to today`);

    // Use the SAP library function to get customer tickler data
    let sapResponse = {};
    try {
      console.log(`Calling SAPAPIFunctionsLibrary.getInactiveCustomers with cutoff date: ${formattedCutoffDate}`);

      // Call the SAP function directly (it's in the shared SAPUtils.js file)
      sapResponse = getInactiveCustomers(formattedCutoffDate, formattedTwoYearsAgo);

      console.log(`Retrieved ${sapResponse.customers ? sapResponse.customers.length : 0} inactive customers from SAP`);
    } catch (sapError) {
      throw new Error(`SAP Error: ${sapError.toString()}`);
    }

    // Write to worksheet
    writeCustomerTicklerToWorksheet(sapResponse, clearExisting, monthsThreshold);

    // Log the results
    console.log(`Retrieved ${sapResponse.customers ? sapResponse.customers.length : 0} inactive customers`);

    return sapResponse.customers || [];

  } catch (error) {
    console.error('Error retrieving customer tickler data:', error.toString());
    throw error;
  }
}

/**
 * Writes customer tickler data to the worksheet
 * @param {Object[]|Object} customerData - Array of customer objects or response object
 * @param {boolean} clearExisting - Whether to clear existing data (default: false)
 * @param {number} monthsThreshold - Number of months threshold used for calculation
 */
function writeCustomerTicklerToWorksheet(customerData, clearExisting = false, monthsThreshold = 3) {
  const worksheet = getCustomerTicklerWorksheet(clearExisting);

  // Handle both array format and object with customers property
  let customers = [];
  let customerLookup = {};
  let customerGroupLookup = {};

  if (Array.isArray(customerData)) {
    customers = customerData;
  } else if (customerData && customerData.customers) {
    customers = customerData.customers;
    customerLookup = customerData.customerLookup || {};
    customerGroupLookup = customerData.customerGroupLookup || {};
  }

  if (customers.length === 0) {
    console.log('No customer tickler data to write to worksheet');
    return;
  }

  const dataRows = [];

  customers.forEach(customer => {
    // Calculate days since last order
    let daysSinceLastOrder = '';
    if (customer.LastOrderDate) {
      try {
        const lastOrderDate = new Date(customer.LastOrderDate);
        const today = new Date();
        const timeDiff = today.getTime() - lastOrderDate.getTime();
        daysSinceLastOrder = Math.floor(timeDiff / (1000 * 3600 * 24));
      } catch (dateError) {
        console.log(`Error calculating days since last order for customer ${customer.CardCode}: ${dateError.toString()}`);
      }
    }

    // Format last order date
    let formattedLastOrderDate = '';
    if (customer.LastOrderDate) {
      try {
        const date = new Date(customer.LastOrderDate);
        if (!isNaN(date.getTime())) {
          formattedLastOrderDate = Utilities.formatDate(date, Session.getScriptTimeZone(), 'MM/dd/yyyy');
        }
      } catch (dateError) {
        console.log(`Error formatting last order date for customer ${customer.CardCode}: ${dateError.toString()}`);
      }
    }

    // Format currency values
    const lastOrderAmount = customer.LastOrderAmount || 0;
    const salesLast2Years = customer.SalesLast2Years || 0;
    const salesLast3Years = customer.SalesLast3Years || 0;
    const lifetimeSales = customer.LifetimeSales || 0;

    // Use lookup tables to get descriptive names
    const customerGroupName = customerGroupLookup[customer.U_CustomerGroup] || customer.U_CustomerGroup || '';

    // Try multiple lookup approaches for customer name
    let customerName = '';
    const customerId = customer.U_Customer;

    // Debug logging for customer 305 specifically
    if (String(customerId) === '305') {
      console.log(`Customer 305 lookup debug:`);
      console.log(`  Raw U_Customer value: "${customerId}" (type: ${typeof customerId})`);
      console.log(`  String lookup: "${customerLookup[String(customerId)]}"`);
      console.log(`  Number lookup: "${customerLookup[Number(customerId)]}"`);
      console.log(`  Direct lookup: "${customerLookup[customerId]}"`);
    }

    // Try different lookup approaches
    customerName = customerLookup[customerId] ||
                  customerLookup[String(customerId)] ||
                  customerLookup[Number(customerId)] ||
                  customerId || '';

    // If still showing "Please Select One", log it for debugging
    if (customerName === "Please Select One") {
      console.log(`Customer ${customer.CardCode} (${customer.CardName}) has U_Customer="${customerId}" which resolved to "Please Select One"`);
    }

    const row = [
      customer.CardName || '',           // Business Partner Name
      customer.CardCode || '',           // Business Partner ID
      customerGroupName,                 // Customer Group (looked up name)
      customerName,                      // Customer Name (looked up name)
      formattedLastOrderDate,            // Last Order Date
      lastOrderAmount,                   // Last Order Amount
      salesLast2Years,                   // Sales Last 2 Years
      salesLast3Years,                   // Sales Last 3 Years
      lifetimeSales,                     // Lifetime Sales
      daysSinceLastOrder                 // Days Since Last Order
    ];

    dataRows.push(row);
  });

  if (dataRows.length === 0) {
    console.log('No data rows to write');
    return;
  }

  // Write data starting from row 2 (after headers)
  const startRow = clearExisting ? 2 : worksheet.getLastRow() + 1;
  worksheet.getRange(startRow, 1, dataRows.length, dataRows[0].length).setValues(dataRows);

  // Format currency columns
  const lastOrderAmountColumn = 6; // Column F
  const salesLast2YearsColumn = 7; // Column G
  const salesLast3YearsColumn = 8; // Column H
  const lifetimeSalesColumn = 9;    // Column I

  worksheet.getRange(startRow, lastOrderAmountColumn, dataRows.length, 1).setNumberFormat('$#,##0.00');
  worksheet.getRange(startRow, salesLast2YearsColumn, dataRows.length, 1).setNumberFormat('$#,##0.00');
  worksheet.getRange(startRow, salesLast3YearsColumn, dataRows.length, 1).setNumberFormat('$#,##0.00');
  worksheet.getRange(startRow, lifetimeSalesColumn, dataRows.length, 1).setNumberFormat('$#,##0.00');

  // Auto-resize columns
  worksheet.autoResizeColumns(1, dataRows[0].length);

  console.log(`Wrote ${dataRows.length} customer tickler records to worksheet starting at row ${startRow}`);
}

/**
 * Button function to run Customer Tickler report with 3-month threshold
 * This function can be assigned to a button on the Command worksheet
 */
function runCustomerTickler3Months() {
  try {
    console.log('Running Customer Tickler report for 3 months...');

    // Get customer tickler data for 3 months (clear existing data)
    getCustomerTicklerData(3, true);

    // Format the worksheet
    formatCustomerTicklerWorksheet();

    // Get summary
    const summary = getCustomerTicklerSummary();

    console.log(`Successfully generated Customer Tickler report: ${summary.totalCustomers} inactive customers (3+ months)`);

    return summary;

  } catch (error) {
    console.error('Error running Customer Tickler 3 months:', error.toString());
    SpreadsheetApp.getUi().alert('Error', 'Failed to generate Customer Tickler report: ' + error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

/**
 * Button function to run Customer Tickler report with 6-month threshold
 * This function can be assigned to a button on the Command worksheet
 */
function runCustomerTickler6Months() {
  try {
    console.log('Running Customer Tickler report for 6 months...');

    // Get customer tickler data for 6 months (clear existing data)
    getCustomerTicklerData(6, true);

    // Format the worksheet
    formatCustomerTicklerWorksheet();

    // Get summary
    const summary = getCustomerTicklerSummary();

    console.log(`Successfully generated Customer Tickler report: ${summary.totalCustomers} inactive customers (6+ months)`);

    return summary;

  } catch (error) {
    console.error('Error running Customer Tickler 6 months:', error.toString());
    SpreadsheetApp.getUi().alert('Error', 'Failed to generate Customer Tickler report: ' + error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    throw error;
  }
}

/**
 * Formats the Customer Tickler worksheet for better readability
 */
function formatCustomerTicklerWorksheet() {
  const worksheet = getCustomerTicklerWorksheet();
  const lastRow = worksheet.getLastRow();
  const lastColumn = worksheet.getLastColumn();

  if (lastRow > 1) {
    // Add alternating row colors
    const dataRange = worksheet.getRange(2, 1, lastRow - 1, lastColumn);
    dataRange.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY);

    // Center align the days since last order column (now column J)
    const daysColumn = worksheet.getRange(2, 10, lastRow - 1, 1); // Column J
    daysColumn.setHorizontalAlignment('center');

    console.log('Customer Tickler worksheet formatted successfully');
  }
}

/**
 * Creates a summary of customer tickler data in the worksheet
 * @returns {Object} Summary statistics
 */
function getCustomerTicklerSummary() {
  const worksheet = getCustomerTicklerWorksheet();
  const lastRow = worksheet.getLastRow();

  if (lastRow <= 1) {
    return {
      totalCustomers: 0,
      totalSalesLast2Years: 0,
      totalSalesLast3Years: 0,
      averageDaysSinceLastOrder: 0,
      customersByGroup: {}
    };
  }

  // Get all data
  const dataRange = worksheet.getRange(2, 1, lastRow - 1, worksheet.getLastColumn());
  const data = dataRange.getValues();

  const summary = {
    totalCustomers: data.length,
    totalSalesLast2Years: 0,
    averageDaysSinceLastOrder: 0,
    customersByGroup: {}
  };

  let totalDays = 0;
  let customersWithDays = 0;

  let totalLifetimeSales = 0;

  data.forEach(row => {
    const customerGroup = row[2] || 'Unknown'; // Customer Group column
    const salesLast2Years = parseFloat(row[6]) || 0; // Sales Last 2 Years column
    const salesLast3Years = parseFloat(row[7]) || 0; // Sales Last 3 Years column
    const lifetimeSales = parseFloat(row[8]) || 0; // Lifetime Sales column
    const daysSinceLastOrder = parseInt(row[9]) || 0; // Days Since Last Order column

    summary.totalSalesLast2Years += salesLast2Years;
    summary.totalSalesLast3Years += salesLast3Years;
    totalLifetimeSales += lifetimeSales;

    if (daysSinceLastOrder > 0) {
      totalDays += daysSinceLastOrder;
      customersWithDays++;
    }

    if (summary.customersByGroup[customerGroup]) {
      summary.customersByGroup[customerGroup]++;
    } else {
      summary.customersByGroup[customerGroup] = 1;
    }
  });

  summary.totalLifetimeSales = totalLifetimeSales;

  if (customersWithDays > 0) {
    summary.averageDaysSinceLastOrder = Math.round(totalDays / customersWithDays);
  }

  console.log('Customer Tickler Summary:', summary);
  return summary;
}

/**
 * Clears all data from the Customer Tickler worksheet except headers
 */
function clearCustomerTicklerWorksheet() {
  const worksheet = getCustomerTicklerWorksheet();
  const lastRow = worksheet.getLastRow();

  if (lastRow > 1) {
    worksheet.getRange(2, 1, lastRow - 1, worksheet.getLastColumn()).clear();
    console.log('Customer Tickler worksheet cleared');
  } else {
    console.log('Customer Tickler worksheet is already empty');
  }
}