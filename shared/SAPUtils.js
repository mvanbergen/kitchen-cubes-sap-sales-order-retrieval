/**
 * SAP Business One Sales Order Retrieval Functions
 * Extracted from the main picklist application for reuse in other projects
 */

// Configuration object - loaded from separate config file
// Note: In Google Apps Script, include sap-config.js before this file
// For local development, credentials are loaded from sap-config.js

/**
 * Get SAP configuration - uses global SAP_CONFIG or fallback
 * @returns {Object} SAP configuration object
 */
function getSAPConfig() {
  if (typeof SAP_CONFIG !== 'undefined') {
    return SAP_CONFIG;
  }

  // Fallback configuration for development/testing
  return {
    SAP_BASE_URL: 'https://YOUR_SAP_SERVER:50000/b1s/v1',
    COMPANY_DB: 'YOUR_COMPANY_DATABASE',
    USERNAME: 'your_username',
    PASSWORD: 'your_password'
  };
}

/**
 * Authenticate with SAP B1 and return session cookie
 * @returns {string} Session cookie for authenticated requests
 */
function authenticateWithSAP() {
  const config = getSAPConfig();
  const loginUrl = `${config.SAP_BASE_URL}/Login`;

  const loginPayload = {
    'CompanyDB': config.COMPANY_DB,
    'UserName': config.USERNAME,
    'Password': config.PASSWORD
  };

  const options = {
    'method': 'POST',
    'headers': {
      'Content-Type': 'application/json'
    },
    'payload': JSON.stringify(loginPayload),
    'muteHttpExceptions': true  // This will help us see the full error response
  };

  try {
    Logger.log('Attempting SAP B1 login...');
    const response = UrlFetchApp.fetch(loginUrl, options);
    const responseCode = response.getResponseCode();

    Logger.log(`Login response code: ${responseCode}`);

    if (responseCode !== 200) {
      const errorText = response.getContentText();
      Logger.log(`Login failed. Response: ${errorText}`);
      throw new Error(`Login failed with status: ${responseCode}. Response: ${errorText}`);
    }

    // Extract session cookie from response headers
    const headers = response.getAllHeaders();
    let sessionCookie = null;

    Logger.log('Response headers:', Object.keys(headers));

    // Check for Set-Cookie header
    if (headers['Set-Cookie']) {
      const cookies = Array.isArray(headers['Set-Cookie']) ? headers['Set-Cookie'] : [headers['Set-Cookie']];
      Logger.log('Found cookies:', cookies);

      for (const cookie of cookies) {
        if (cookie && cookie.includes('B1SESSION')) {
          sessionCookie = cookie.split(';')[0]; // Get just the session part
          Logger.log('Extracted session cookie:', sessionCookie);
          break;
        }
      }
    } else {
      Logger.log('No Set-Cookie header found');
    }

    // Also check for other possible cookie headers
    if (!sessionCookie) {
      const allHeaderKeys = Object.keys(headers);
      for (const key of allHeaderKeys) {
        if (key.toLowerCase().includes('cookie') || key.toLowerCase().includes('session')) {
          Logger.log(`Found potential session header ${key}:`, headers[key]);
          if (headers[key] && headers[key].includes('B1SESSION')) {
            sessionCookie = headers[key].split(';')[0];
            break;
          }
        }
      }
    }

    if (!sessionCookie) {
      Logger.log('All response headers:', headers);
      throw new Error('No session cookie found in login response. Check credentials and SAP server configuration.');
    }

    Logger.log('Authentication successful');
    Logger.log('Session cookie type:', typeof sessionCookie);
    return String(sessionCookie); // Ensure it's always a string

  } catch (error) {
    Logger.log('Authentication error: ' + error.toString());
    throw error;
  }
}

/**
 * Fetch sales orders from SAP B1 for a specific date (LEGACY - DO NOT USE)
 * @param {string} sessionCookie - The authenticated session cookie
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Array} Array of sales order objects
 */
function getSalesOrdersByDateLEGACY(sessionCookie, date) {
  const ordersUrl = `${getSAPConfig().SAP_BASE_URL}/Orders?$filter=DocDate eq '${date}'`;

  const options = {
    'method': 'GET',
    'headers': {
      'Cookie': sessionCookie,
      'Content-Type': 'application/json'
    },
    'muteHttpExceptions': true
  };

  try {
    Logger.log(`Fetching orders for date: ${date}`);
    Logger.log(`Using session cookie: ${sessionCookie ? String(sessionCookie).substring(0, 50) + '...' : 'null'}`);

    const response = UrlFetchApp.fetch(ordersUrl, options);
    const responseCode = response.getResponseCode();

    Logger.log(`Orders request response code: ${responseCode}`);

    if (responseCode !== 200) {
      const errorText = response.getContentText();
      Logger.log(`Orders request failed. Response: ${errorText}`);
      throw new Error(`Orders request failed with status: ${responseCode}. Response: ${errorText}`);
    }

    const data = JSON.parse(response.getContentText());
    Logger.log(`Found ${data.value ? data.value.length : 0} orders for date: ${date}`);

    return data.value || [];

  } catch (error) {
    Logger.log('Orders fetch error: ' + error.toString());
    throw error;
  }
}

/**
 * Combined authentication and data fetch for delivery date range filtering
 * @param {string} startDate - Start delivery date in YYYY-MM-DD format
 * @param {string} endDate - End delivery date in YYYY-MM-DD format
 * @returns {Array} Array of sales order objects
 */
function getOrdersByDeliveryDateRange(startDate, endDate) {
  const config = getSAPConfig();
  const loginUrl = `${config.SAP_BASE_URL}/Login`;
  const ordersUrl = `${config.SAP_BASE_URL}/Orders?$filter=DocDueDate ge '${startDate}' and DocDueDate le '${endDate}'`;

  const loginPayload = {
    'CompanyDB': config.COMPANY_DB,
    'UserName': config.USERNAME,
    'Password': config.PASSWORD
  };

  const loginOptions = {
    'method': 'POST',
    'headers': {
      'Content-Type': 'application/json'
    },
    'payload': JSON.stringify(loginPayload),
    'muteHttpExceptions': true
  };

  try {
    Logger.log('Authenticating and fetching orders by delivery date range...');
    Logger.log('Delivery date range:', startDate, 'to', endDate);

    // Step 1: Login
    const loginResponse = UrlFetchApp.fetch(loginUrl, loginOptions);

    if (loginResponse.getResponseCode() !== 200) {
      const errorText = loginResponse.getContentText();
      throw new Error(`Login failed: ${loginResponse.getResponseCode()}. ${errorText}`);
    }

    // Step 2: Extract session cookie
    const headers = loginResponse.getAllHeaders();
    let sessionCookie = null;

    if (headers['Set-Cookie']) {
      const cookies = Array.isArray(headers['Set-Cookie']) ? headers['Set-Cookie'] : [headers['Set-Cookie']];

      for (const cookie of cookies) {
        if (cookie && cookie.includes('B1SESSION')) {
          sessionCookie = cookie.split(';')[0].trim();
          break;
        }
      }
    }

    if (!sessionCookie) {
      throw new Error('No session cookie found in login response');
    }

    Logger.log('Session cookie extracted successfully');

    // Step 3: Fetch orders by delivery date range
    const ordersOptions = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    Logger.log('Orders URL:', ordersUrl);

    const ordersResponse = UrlFetchApp.fetch(ordersUrl, ordersOptions);
    const responseCode = ordersResponse.getResponseCode();

    Logger.log('Orders response code:', responseCode);

    if (responseCode !== 200) {
      const errorText = ordersResponse.getContentText();
      Logger.log('Orders error response:', errorText);
      throw new Error(`Orders fetch failed: ${responseCode}. ${errorText}`);
    }

    const data = JSON.parse(ordersResponse.getContentText());
    const orders = data.value || [];

    Logger.log(`Successfully fetched ${orders.length} orders for delivery date range ${startDate} to ${endDate}`);

    // Step 4: Build lookup tables for data enrichment
    let colorLookup = {};
    let shippingMethodsLookup = {};
    let warehouseLocationsLookup = {};
    let contactsLookup = {};
    let deliveryZonesLookup = {};
    let salesPeopleLookup = {};

    // Get lookup data with the existing session
    try {
      colorLookup = getColorLookup(sessionCookie);
      shippingMethodsLookup = getShippingMethodsLookup(sessionCookie);
      warehouseLocationsLookup = getWarehouseLocationsLookup(sessionCookie);
      Logger.log('=== About to call getContactsLookup for delivery date range ===');
      contactsLookup = getContactsLookup(sessionCookie, orders);
      Logger.log('=== Completed getContactsLookup call for delivery date range ===');
      deliveryZonesLookup = getDeliveryZonesLookup(sessionCookie);
      salesPeopleLookup = getSalesPeopleLookup(sessionCookie);
      Logger.log('Successfully retrieved lookup tables for delivery date range');
    } catch (lookupError) {
      Logger.log('Lookup tables failed for delivery date range, proceeding without them: ' + lookupError.toString());
    }

    // Step 5: Logout
    try {
      const logoutOptions = {
        'method': 'POST',
        'headers': { 'Cookie': sessionCookie },
        'muteHttpExceptions': true
      };
      UrlFetchApp.fetch(`${config.SAP_BASE_URL}/Logout`, logoutOptions);
    } catch (logoutError) {
      Logger.log('Logout error (ignored): ' + logoutError.toString());
    }

    // Return structured response like retrieveSalesOrdersForDate
    return {
      orders: orders,
      colorLookup: colorLookup,
      shippingMethodsLookup: shippingMethodsLookup,
      warehouseLocationsLookup: warehouseLocationsLookup,
      contactsLookup: contactsLookup,
      deliveryZonesLookup: deliveryZonesLookup,
      salesPeopleLookup: salesPeopleLookup,
      startDate: startDate,
      endDate: endDate,
      totalOrders: orders.length
    };

  } catch (error) {
    Logger.log('Delivery date range fetch error: ' + error.toString());
    throw error;
  }
}

/**
 * Combined authentication and data fetch in one operation to minimize session timeout risk
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Array} Array of sales order objects
 */
function getOrdersWithFreshAuth(date) {
  const config = getSAPConfig();
  const loginUrl = `${config.SAP_BASE_URL}/Login`;
  const ordersUrl = `${config.SAP_BASE_URL}/Orders?$filter=DocDate eq '${date}'`;

  const loginPayload = {
    'CompanyDB': config.COMPANY_DB,
    'UserName': config.USERNAME,
    'Password': config.PASSWORD
  };

  const loginOptions = {
    'method': 'POST',
    'headers': {
      'Content-Type': 'application/json'
    },
    'payload': JSON.stringify(loginPayload),
    'muteHttpExceptions': true
  };

  try {
    Logger.log('Authenticating and fetching orders in single operation...');
    Logger.log('Date parameter received:', date);
    Logger.log('Date type:', typeof date);

    // Step 1: Login
    const loginResponse = UrlFetchApp.fetch(loginUrl, loginOptions);

    if (loginResponse.getResponseCode() !== 200) {
      const errorText = loginResponse.getContentText();
      throw new Error(`Login failed: ${loginResponse.getResponseCode()}. ${errorText}`);
    }

    // Step 2: Extract session cookie immediately
    const headers = loginResponse.getAllHeaders();
    let sessionCookie = null;

    Logger.log('All response headers:', headers);

    if (headers['Set-Cookie']) {
      const cookies = Array.isArray(headers['Set-Cookie']) ? headers['Set-Cookie'] : [headers['Set-Cookie']];
      Logger.log('Found Set-Cookie headers:', cookies);

      for (const cookie of cookies) {
        Logger.log('Processing cookie:', cookie);
        if (cookie && cookie.includes('B1SESSION')) {
          // Extract the full B1SESSION cookie value
          sessionCookie = cookie.split(';')[0].trim();
          Logger.log('Extracted session cookie:', sessionCookie);
          break;
        }
      }
    } else {
      Logger.log('No Set-Cookie header found');
    }

    // Also check for alternate header formats
    if (!sessionCookie) {
      const headerKeys = Object.keys(headers);
      for (const key of headerKeys) {
        Logger.log(`Checking header ${key}:`, headers[key]);
        if (headers[key] && String(headers[key]).includes('B1SESSION')) {
          sessionCookie = String(headers[key]).split(';')[0].trim();
          Logger.log(`Found session in ${key}:`, sessionCookie);
          break;
        }
      }
    }

    if (!sessionCookie) {
      throw new Error('No session cookie found in login response');
    }

    Logger.log('Session cookie extracted successfully');
    Logger.log('Cookie length:', sessionCookie.length);
    Logger.log('Cookie starts with:', sessionCookie.substring(0, 20) + '...');

    // Step 3: Fetch orders immediately with the fresh session
    const ordersOptions = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    Logger.log('Orders URL:', ordersUrl);
    Logger.log('Orders request headers:', ordersOptions.headers);

    const ordersResponse = UrlFetchApp.fetch(ordersUrl, ordersOptions);
    const responseCode = ordersResponse.getResponseCode();

    Logger.log('Orders response code:', responseCode);

    if (responseCode !== 200) {
      const errorText = ordersResponse.getContentText();
      Logger.log('Orders error response:', errorText);
      throw new Error(`Orders fetch failed: ${responseCode}. ${errorText}`);
    }

    const data = JSON.parse(ordersResponse.getContentText());
    const orders = data.value || [];

    Logger.log(`Successfully fetched ${orders.length} orders`);

    // Debug: Log the structure of the first order to see all available fields
    if (orders.length > 0) {
      Logger.log('Sample order structure:');
      Logger.log('Order keys:', Object.keys(orders[0]));
      Logger.log('First order details:', orders[0]);

      // Check line items structure if available
      if (orders[0].DocumentLines && orders[0].DocumentLines.length > 0) {
        Logger.log('Sample line item structure:');
        Logger.log('Line item keys:', Object.keys(orders[0].DocumentLines[0]));
        Logger.log('First line item details:', orders[0].DocumentLines[0]);
      }
    }

    // Step 4: Quick logout
    try {
      const logoutOptions = {
        'method': 'POST',
        'headers': { 'Cookie': sessionCookie },
        'muteHttpExceptions': true
      };
      UrlFetchApp.fetch(`${config.SAP_BASE_URL}/Logout`, logoutOptions);
    } catch (logoutError) {
      Logger.log('Logout error (ignored): ' + logoutError.toString());
    }

    return orders;

  } catch (error) {
    Logger.log('Combined auth/fetch error: ' + error.toString());
    throw error;
  }
}

/**
 * Fetch a single sales order from SAP B1 by DocNum
 * @param {string} sessionCookie - The authenticated session cookie
 * @param {string|number} docNum - The document number of the order
 * @returns {Object|null} Single sales order object or null if not found
 */
function getSingleOrderByDocNum(sessionCookie, docNum) {
  const orderUrl = `${getSAPConfig().SAP_BASE_URL}/Orders?$filter=DocNum eq ${docNum}`;

  const options = {
    'method': 'GET',
    'headers': {
      'Cookie': sessionCookie,
      'Content-Type': 'application/json'
    }
  };

  try {
    const response = UrlFetchApp.fetch(orderUrl, options);

    if (response.getResponseCode() !== 200) {
      throw new Error(`Single order request failed with status: ${response.getResponseCode()}`);
    }

    const data = JSON.parse(response.getContentText());
    Logger.log(`Found ${data.value ? data.value.length : 0} orders for DocNum ${docNum}`);

    if (data.value && data.value.length > 0) {
      return data.value[0]; // Return the first (should be only) order
    } else {
      return null;
    }

  } catch (error) {
    Logger.log('Single order fetch error: ' + error.toString());
    throw error;
  }
}

/**
 * Get color lookup table from CF_CABINETCOLORS User Defined Table
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Color lookup object mapping codes to names
 */
function getColorLookup(sessionCookie) {
  try {
    const colorUrl = `${getSAPConfig().SAP_BASE_URL}/U_CF_CABINETCOLORS`;
    Logger.log(`Fetching color lookup table from: ${colorUrl}`);

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      }
    };

    const response = UrlFetchApp.fetch(colorUrl, options);
    Logger.log(`Color lookup response status: ${response.getResponseCode()}`);

    if (response.getResponseCode() === 200) {
      const data = JSON.parse(response.getContentText());
      const colorLookup = {};

      // Build lookup object: code -> name
      if (data.value && data.value.length > 0) {
        data.value.forEach(color => {
          colorLookup[color.Code] = color.Name;
        });
        Logger.log(`Loaded ${Object.keys(colorLookup).length} color mappings`);
      }

      return colorLookup;
    } else {
      Logger.log(`Color lookup failed with status ${response.getResponseCode()}: ${response.getContentText()}`);
    }

  } catch (error) {
    Logger.log(`Error fetching color lookup: ${error.toString()}`);
  }

  return {}; // Return empty object if lookup fails
}

/**
 * Get shipping methods lookup from SAP B1
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Shipping methods lookup object mapping codes to names
 */
function getShippingMethodsLookup(sessionCookie) {
  try {
    const shippingUrl = `${getSAPConfig().SAP_BASE_URL}/ShippingTypes`;
    Logger.log(`Fetching shipping methods lookup from: ${shippingUrl}`);

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    const response = UrlFetchApp.fetch(shippingUrl, options);
    const responseCode = response.getResponseCode();

    Logger.log(`Shipping methods response status: ${responseCode}`);

    if (responseCode === 200) {
      const data = JSON.parse(response.getContentText());
      const shippingLookup = {};

      // Build lookup object: code -> name
      if (data.value && data.value.length > 0) {
        data.value.forEach(shipping => {
          shippingLookup[shipping.Code] = shipping.Name;
        });
        Logger.log(`Loaded ${Object.keys(shippingLookup).length} shipping method mappings`);
      }

      return shippingLookup;
    } else {
      Logger.log(`Shipping methods lookup failed with status ${responseCode}: ${response.getContentText()}`);
    }

  } catch (error) {
    Logger.log(`Error fetching shipping methods lookup: ${error.toString()}`);
  }

  return {}; // Return empty object if lookup fails
}

/**
 * Get warehouse locations lookup from SAP B1
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Object with warehouse location codes as keys and names as values
 */
function getWarehouseLocationsLookup(sessionCookie) {
  try {
    const warehouseUrl = `${getSAPConfig().SAP_BASE_URL}/Warehouses`;
    Logger.log(`Fetching warehouse locations lookup from: ${warehouseUrl}`);

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    const response = UrlFetchApp.fetch(warehouseUrl, options);
    const responseCode = response.getResponseCode();

    Logger.log(`Warehouse locations response status: ${responseCode}`);

    if (responseCode === 200) {
      const data = JSON.parse(response.getContentText());
      const warehouseLookup = {};

      // Build lookup object: code -> name
      if (data.value && data.value.length > 0) {
        data.value.forEach(warehouse => {
          warehouseLookup[warehouse.WarehouseCode] = warehouse.WarehouseName;
        });
        Logger.log(`Loaded ${Object.keys(warehouseLookup).length} warehouse location mappings`);
      }

      return warehouseLookup;
    } else {
      Logger.log(`Warehouse locations lookup failed with status ${responseCode}: ${response.getContentText()}`);
    }

  } catch (error) {
    Logger.log(`Error fetching warehouse locations lookup: ${error.toString()}`);
  }

  Logger.log('Warehouse locations lookup failed, returning empty lookup');
  return {};
}

/**
 * Get contact information for each individual order using Orders expansion
 * @param {string} sessionCookie - The authenticated session cookie
 * @param {Array} orders - The orders array to get contact info for
 * @returns {Object} Object with DocEntry as keys and contact detail objects as values
 */
function getContactsLookup(sessionCookie, orders) {
  console.log('=== STARTING getContactsLookup function ===');
  Logger.log('=== STARTING getContactsLookup function ===');

  const contactsLookup = {};

  console.log(`Getting contact information for ${orders.length} orders using Orders expansion`);
  Logger.log(`Getting contact information for ${orders.length} orders using Orders expansion`);

  try {
    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    let totalContacts = 0;

    // For each order, get the contact info using Orders(DocEntry)?$expand=BusinessPartner
    for (const order of orders.slice(0, 20)) { // Limit to avoid too many API calls
      if (!order.ContactPersonCode || order.ContactPersonCode === 0) {
        continue; // Skip orders without contact person codes
      }

      const orderUrl = `${getSAPConfig().SAP_BASE_URL}/Orders(${order.DocEntry})?$expand=BusinessPartner&$select=DocEntry,ContactPersonCode,BusinessPartner`;


      const response = UrlFetchApp.fetch(orderUrl, options);
      const responseCode = response.getResponseCode();

      if (responseCode === 200) {
        const orderData = JSON.parse(response.getContentText());

        if (orderData.BusinessPartner && orderData.BusinessPartner.ContactEmployees) {
          // Find the specific contact matching the ContactPersonCode
          const matchingContact = orderData.BusinessPartner.ContactEmployees.find(
            contact => String(contact.InternalCode) === String(order.ContactPersonCode)
          );

          if (matchingContact) {
            const firstName = matchingContact.FirstName || '';
            const lastName = matchingContact.LastName || '';
            const email = matchingContact.E_Mail || '';
            const phone = matchingContact.Phone1 || '';
            const mobilePhone = matchingContact.MobilePhone || '';
            const fullName = matchingContact.Name || `${firstName} ${lastName}`.trim();

            // Only log contact info if there's useful data
            if (phone || mobilePhone || email) {
              Logger.log(`Contact ${order.ContactPersonCode}: Phone1="${phone}", MobilePhone="${mobilePhone}", Email="${email}"`);
            }

            // Store by DocEntry for easy lookup
            contactsLookup[order.DocEntry] = {
              name: fullName || `Contact ${order.ContactPersonCode}`,
              firstName: firstName,
              lastName: lastName,
              email: email,
              phone: phone,
              mobilePhone: mobilePhone,
              contactPersonCode: order.ContactPersonCode
            };

            totalContacts++;
          }
        }
      } else {
        Logger.log(`Order ${order.DocEntry} expansion failed: ${response.getContentText()}`);
      }
    }

    Logger.log(`Successfully loaded ${totalContacts} contact mappings from ${orders.length} orders`);
    Logger.log(`Contact lookup keys (DocEntry): ${JSON.stringify(Object.keys(contactsLookup).slice(0, 10))}`);

    return contactsLookup;

  } catch (error) {
    Logger.log(`Error with Orders expansion: ${error.toString()}`);
  }

  Logger.log('Contact lookup failed, returning empty lookup');
  return {};
}

/**
 * Get delivery zones lookup from SAP B1 - tries multiple possible endpoints
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Object with delivery zone codes as keys and names as values
 */
function getDeliveryZonesLookup(sessionCookie) {
  const deliveryZonesLookup = {};

  // Use the working primary method
  try {
    const url = `${getSAPConfig().SAP_BASE_URL}/UserFieldsMD?$filter=Name eq 'DeliveryZone' and TableName eq 'ORDR'`;
    Logger.log(`Fetching delivery zones from: ${url}`);

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();

    if (responseCode === 200) {
      const data = JSON.parse(response.getContentText());

      if (data.value && data.value.length > 0) {
        let foundMappings = 0;
        data.value.forEach(item => {
          if (item.ValidValuesMD && Array.isArray(item.ValidValuesMD)) {
            item.ValidValuesMD.forEach(validValue => {
              const vCode = validValue.Value;
              const vName = validValue.Description;
              if (vCode && vName && vCode !== vName) {
                deliveryZonesLookup[vCode] = vName;
                foundMappings++;
              }
            });
          }
        });

        if (foundMappings > 0) {
          Logger.log(`Successfully loaded ${foundMappings} delivery zone mappings`);
          return deliveryZonesLookup;
        }
      }
    } else {
      Logger.log(`Delivery zones request failed with status ${responseCode}`);
    }
  } catch (error) {
    Logger.log(`Error fetching delivery zones: ${error.toString()}`);
  }

  Logger.log('Delivery zones lookup failed, returning empty lookup');
  return {};
}

/**
 * Get salespeople lookup from SAP B1
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Object with salesperson codes as keys and names as values
 */
function getSalesPeopleLookup(sessionCookie) {
  const salesPeopleLookup = {};

  try {
    Logger.log(`Starting paginated salespeople lookup...`);

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    let skip = 0;
    const pageSize = 20;
    let totalRecords = 0;
    let hasMoreRecords = true;

    // Paginate through all salespeople
    while (hasMoreRecords) {
      const salesPeopleUrl = `${getSAPConfig().SAP_BASE_URL}/SalesPersons?$top=${pageSize}&$skip=${skip}`;
      Logger.log(`Fetching salespeople page: skip=${skip}, top=${pageSize}`);

      const response = UrlFetchApp.fetch(salesPeopleUrl, options);
      const responseCode = response.getResponseCode();

      if (responseCode === 200) {
        const data = JSON.parse(response.getContentText());
        const recordsInPage = data.value ? data.value.length : 0;

        Logger.log(`Page ${Math.floor(skip / pageSize) + 1}: Retrieved ${recordsInPage} records`);

        if (recordsInPage > 0) {
          // Process the salespeople in this page
          data.value.forEach(salesperson => {
            const code = String(salesperson.SalesEmployeeCode);
            const name = salesperson.SalesEmployeeName;
            const active = salesperson.Active;

            if (code && name) {
              salesPeopleLookup[code] = name;

              // Log inactive salespeople
              if (active === 'N') {
                Logger.log(`Found inactive salesperson: ${code} - ${name}`);
              }

              // Check for specific missing codes we're looking for
              if (['20', '22', '24'].includes(code)) {
                Logger.log(`FOUND missing salesperson: ${code} - ${name} (Active: ${active})`);
              }
            }
          });

          totalRecords += recordsInPage;

          // Check if we should continue (if we got less than pageSize, we're done)
          if (recordsInPage < pageSize) {
            hasMoreRecords = false;
            Logger.log(`Last page reached (${recordsInPage} < ${pageSize} records)`);
          } else {
            skip += pageSize;
          }
        } else {
          hasMoreRecords = false;
          Logger.log(`No records in page, stopping pagination`);
        }
      } else {
        Logger.log(`Salespeople request failed with status ${responseCode}: ${response.getContentText()}`);
        hasMoreRecords = false;
      }

      // Safety check to prevent infinite loops
      if (skip > 1000) {
        Logger.log(`Safety limit reached (skip > 1000), stopping pagination`);
        hasMoreRecords = false;
      }
    }

    Logger.log(`Completed salespeople lookup: ${totalRecords} total records, ${Object.keys(salesPeopleLookup).length} valid mappings`);
    Logger.log(`All salesperson codes: [${Object.keys(salesPeopleLookup).sort((a, b) => parseInt(a) - parseInt(b)).join(', ')}]`);

    // Check final status of missing codes
    const missingCodes = ['20', '22', '24'];
    const foundCodes = missingCodes.filter(code => salesPeopleLookup[code]);
    const stillMissingCodes = missingCodes.filter(code => !salesPeopleLookup[code]);

    if (foundCodes.length > 0) {
      Logger.log(`✅ Successfully found missing salesperson codes: ${foundCodes.join(', ')}`);
    }
    if (stillMissingCodes.length > 0) {
      Logger.log(`❌ Still missing salesperson codes: ${stillMissingCodes.join(', ')} - these may not exist in the system`);
    }

  } catch (error) {
    Logger.log(`Error in paginated salespeople lookup: ${error.toString()}`);
  }

  return salesPeopleLookup;
}

/**
 * Get item group information from SAP B1
 * @param {string} sessionCookie - The authenticated session cookie
 * @param {number} groupCode - The item group code
 * @returns {Object|null} Item group object with name information
 */
function getItemGroup(sessionCookie, groupCode) {
  const itemGroupUrl = `${getSAPConfig().SAP_BASE_URL}/ItemGroups(${groupCode})`;

  const options = {
    'method': 'GET',
    'headers': {
      'Cookie': sessionCookie,
      'Content-Type': 'application/json'
    }
  };

  try {
    const response = UrlFetchApp.fetch(itemGroupUrl, options);

    if (response.getResponseCode() === 200) {
      const data = JSON.parse(response.getContentText());
      Logger.log(`Retrieved item group: ${groupCode} -> ${data.GroupName}`);
      return data;
    } else if (response.getResponseCode() === 404) {
      Logger.log(`Item group ${groupCode} not found`);
      return null;
    } else {
      Logger.log(`Item group request failed with status: ${response.getResponseCode()}`);
      return null;
    }

  } catch (error) {
    Logger.log('Item group fetch error: ' + error.toString());
    return null;
  }
}

/**
 * Get item details from SAP B1
 * @param {string} sessionCookie - The authenticated session cookie
 * @param {string} itemCode - The item code to retrieve
 * @returns {Object|null} Item object with details including group information
 */
function getItemDetails(sessionCookie, itemCode) {
  const itemUrl = `${getSAPConfig().SAP_BASE_URL}/Items('${itemCode}')`;

  const options = {
    'method': 'GET',
    'headers': {
      'Cookie': sessionCookie,
      'Content-Type': 'application/json'
    }
  };

  try {
    const response = UrlFetchApp.fetch(itemUrl, options);

    if (response.getResponseCode() === 200) {
      const data = JSON.parse(response.getContentText());
      Logger.log(`Retrieved item details for: ${itemCode}`);
      return data;
    } else if (response.getResponseCode() === 404) {
      Logger.log(`Item ${itemCode} not found`);
      return null;
    } else {
      Logger.log(`Item details request failed with status: ${response.getResponseCode()}`);
      return null;
    }

  } catch (error) {
    Logger.log('Item details fetch error: ' + error.toString());
    return null;
  }
}

/**
 * Logout from SAP B1 to clean up the session
 * @param {string} sessionCookie - The authenticated session cookie
 */
function logout(sessionCookie) {
  const config = getSAPConfig();
  const logoutUrl = `${config.SAP_BASE_URL}/Logout`;

  const options = {
    'method': 'POST',
    'headers': {
      'Cookie': sessionCookie
    }
  };

  try {
    UrlFetchApp.fetch(logoutUrl, options);
    Logger.log('Logged out successfully');
  } catch (error) {
    Logger.log('Logout error (non-critical): ' + error.toString());
  }
}

/**
 * Robust function to fetch orders with automatic re-authentication on session timeout
 * @param {string} sessionCookie - Current session cookie
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Array} Array of sales order objects
 */
function getSalesOrdersByDateWithRetry(sessionCookie, date, retryCount = 0) {
  if (retryCount > 2) {
    throw new Error('Maximum retry attempts reached for fetching orders');
  }

  try {
    return getSalesOrdersByDateLEGACY(sessionCookie, date);
  } catch (error) {
    if (error.toString().includes('401') && error.toString().includes('Invalid session')) {
      Logger.log(`Session timeout detected on attempt ${retryCount + 1}. Re-authenticating...`);

      // Re-authenticate and try again
      const newSessionCookie = authenticateWithSAP();
      return getSalesOrdersByDateWithRetry(newSessionCookie, date, retryCount + 1);
    } else {
      throw error; // Re-throw non-session errors
    }
  }
}

/**
 * Main function to retrieve sales orders for a specific date
 * This is the primary function you'll use in your new project
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Object} Object containing orders and color lookup data
 */
function retrieveSalesOrdersForDate(date) {
  console.log('=== ENTERED retrieveSalesOrdersForDate ===');
  Logger.log('=== ENTERED retrieveSalesOrdersForDate ===');
  try {
    console.log(`Starting retrieval of sales orders for date: ${date} - Using NEW approach`);
    Logger.log(`Starting retrieval of sales orders for date: ${date} - Using NEW approach`);

    // Use the new combined approach to minimize session timeout risk
    const orders = getOrdersWithFreshAuth(date);

    // Get lookup tables for data enrichment
    let colorLookup = {};
    let shippingMethodsLookup = {};
    let warehouseLocationsLookup = {};
    let contactsLookup = {};
    let deliveryZonesLookup = {};
    let salesPeopleLookup = {};

    // Try to get lookup data with a fresh session (optional - won't fail main process)
    try {
      const sessionCookie = authenticateWithSAP();

      try {
        colorLookup = getColorLookup(sessionCookie);
        shippingMethodsLookup = getShippingMethodsLookup(sessionCookie);
        warehouseLocationsLookup = getWarehouseLocationsLookup(sessionCookie);
        console.log('=== About to call getContactsLookup ===');
        Logger.log('=== About to call getContactsLookup ===');
        contactsLookup = getContactsLookup(sessionCookie, orders);
        console.log('=== Completed getContactsLookup call ===');
        Logger.log('=== Completed getContactsLookup call ===');
        deliveryZonesLookup = getDeliveryZonesLookup(sessionCookie);
        salesPeopleLookup = getSalesPeopleLookup(sessionCookie);
        Logger.log('Successfully retrieved lookup tables');
      } catch (lookupError) {
        console.log('=== LOOKUP TABLES FAILED ===');
        Logger.log('=== LOOKUP TABLES FAILED ===');
        Logger.log('Lookup tables failed, proceeding without them: ' + lookupError.toString());
      } finally {
        logout(sessionCookie);
      }
    } catch (lookupSessionError) {
      Logger.log('Could not get session for lookup tables: ' + lookupSessionError.toString());
    }

    Logger.log(`Successfully retrieved ${orders.length} orders for date: ${date}`);

    // Debug: Log what contact codes are in the orders
    const contactCodes = orders.map(order => order.CntctCode).filter(code => code != null && code !== '' && code !== 0);
    const uniqueContactCodes = [...new Set(contactCodes)];
    Logger.log(`Contact codes found in orders: ${JSON.stringify(uniqueContactCodes)}`);
    Logger.log(`Total unique contact codes: ${uniqueContactCodes.length}`);

    if (orders.length > 0 && orders[0]) {
      Logger.log(`Sample order contact fields: CntctCode=${orders[0].CntctCode}, ContactPerson=${orders[0].ContactPerson}`);
      Logger.log(`Sample order keys: ${JSON.stringify(Object.keys(orders[0]).filter(key => key.toLowerCase().includes('contact') || key.toLowerCase().includes('cntct')))}`);
    }

    return {
      orders: orders,
      colorLookup: colorLookup,
      shippingMethodsLookup: shippingMethodsLookup,
      warehouseLocationsLookup: warehouseLocationsLookup,
      contactsLookup: contactsLookup,
      deliveryZonesLookup: deliveryZonesLookup,
      salesPeopleLookup: salesPeopleLookup,
      date: date,
      totalOrders: orders.length
    };

  } catch (error) {
    Logger.log('Error retrieving sales orders: ' + error.toString());
    throw error;
  }
}

/**
 * Main function to retrieve a single sales order by DocNum
 * @param {string|number} docNum - The document number of the order
 * @returns {Object} Object containing the order and color lookup data
 */
function retrieveSingleOrder(docNum) {
  try {
    // Authenticate with SAP
    const sessionCookie = authenticateWithSAP();

    if (!sessionCookie) {
      throw new Error('Authentication failed');
    }

    // Fetch color lookup table
    const colorLookup = getColorLookup(sessionCookie);

    // Fetch the single order
    const order = getSingleOrderByDocNum(sessionCookie, docNum);

    // Clean up the session
    logout(sessionCookie);

    if (!order) {
      Logger.log(`No order found for DocNum: ${docNum}`);
      return {
        order: null,
        colorLookup: colorLookup,
        docNum: docNum,
        found: false
      };
    }

    Logger.log(`Successfully retrieved order ${docNum}`);

    return {
      order: order,
      colorLookup: colorLookup,
      docNum: docNum,
      found: true
    };

  } catch (error) {
    Logger.log('Error retrieving single order: ' + error.toString());
    throw error;
  }
}

/**
 * Convenience function to get yesterday's orders
 * @returns {Object} Object containing orders and color lookup data for yesterday
 */
function getYesterdaysOrders() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const dateStr = yesterday.toISOString().split('T')[0];

  return retrieveSalesOrdersForDate(dateStr);
}

/**
 * Helper function to format date from Date object to YYYY-MM-DD string
 * @param {Date} date - JavaScript Date object
 * @returns {string} Date in YYYY-MM-DD format
 */
function formatDateForSAP(date) {
  return date.toISOString().split('T')[0];
}

/**
 * Example usage function - demonstrates how to use the extracted functions
 */
function exampleUsage() {
  try {
    // Example 1: Get orders for a specific date
    const ordersData = retrieveSalesOrdersForDate('2025-01-20');
    Logger.log(`Retrieved ${ordersData.totalOrders} orders`);

    // Example 2: Get yesterday's orders
    const yesterdayData = getYesterdaysOrders();
    Logger.log(`Yesterday had ${yesterdayData.totalOrders} orders`);

    // Example 3: Get a single order by DocNum
    const singleOrderData = retrieveSingleOrder(12345);
    if (singleOrderData.found) {
      Logger.log(`Found order ${singleOrderData.order.DocNum} from ${singleOrderData.order.CardName}`);
    } else {
      Logger.log(`Order ${singleOrderData.docNum} not found`);
    }

    // Example 4: Access individual orders and their line items with color translation
    ordersData.orders.forEach(order => {
      Logger.log(`Order ${order.DocNum} from ${order.CardName}`);
      if (order.DocumentLines) {
        order.DocumentLines.forEach(line => {
          const colorName = ordersData.colorLookup[line.U_CF_Color] || line.U_CF_Color;
          Logger.log(`  Item: ${line.ItemCode}, Qty: ${line.Quantity}, Color: ${colorName}`);
        });
      }
    });

    // Example 5: Manual session management for multiple operations
    const sessionCookie = authenticateWithSAP();
    try {
      // Get color lookup once for efficiency
      const colorLookup = getColorLookup(sessionCookie);

      // Get multiple orders
      const orders1 = getSalesOrdersByDateLEGACY(sessionCookie, '2025-01-20');
      const orders2 = getSalesOrdersByDateLEGACY(sessionCookie, '2025-01-21');

      // Get item details if needed
      const itemDetails = getItemDetails(sessionCookie, 'SAMPLE_ITEM');
      if (itemDetails) {
        const groupDetails = getItemGroup(sessionCookie, itemDetails.GroupCode);
        Logger.log(`Item group: ${groupDetails ? groupDetails.GroupName : 'Unknown'}`);
      }

    } finally {
      logout(sessionCookie);
    }

  } catch (error) {
    Logger.log('Example usage error: ' + error.toString());
  }
}

/**
 * Retrieves business partners who haven't placed orders in the specified time period
 * Only includes business partners where U_CustomerGroup = '1' (Management Group)
 * @param {string} cutoffDate - Date in YYYY-MM-DD format (orders before this date indicate inactive customers)
 * @param {string} salesPeriodStart - Date in YYYY-MM-DD format (start date for 2-year sales calculation)
 * @returns {Object} Object containing inactive customers and summary data
 */
function getInactiveCustomers(cutoffDate, salesPeriodStart) {
  const config = getSAPConfig();
  const loginUrl = `${config.SAP_BASE_URL}/Login`;

  // Build the query to get business partners in Management Group (using code value '1')
  const businessPartnersUrl = `${config.SAP_BASE_URL}/BusinessPartners?$filter=U_CustomerGroup eq '1'&$select=CardCode,CardName,U_CustomerGroup,U_Customer`;

  const loginPayload = {
    'CompanyDB': config.COMPANY_DB,
    'UserName': config.USERNAME,
    'Password': config.PASSWORD
  };

  const loginOptions = {
    'method': 'POST',
    'headers': {
      'Content-Type': 'application/json'
    },
    'payload': JSON.stringify(loginPayload),
    'muteHttpExceptions': true
  };

  try {
    Logger.log('Authenticating and fetching inactive customers...');
    Logger.log(`Cutoff date: ${cutoffDate}, Sales period start: ${salesPeriodStart}`);

    // Step 1: Login
    const loginResponse = UrlFetchApp.fetch(loginUrl, loginOptions);

    if (loginResponse.getResponseCode() !== 200) {
      const errorText = loginResponse.getContentText();
      throw new Error(`Login failed: ${loginResponse.getResponseCode()}. ${errorText}`);
    }

    // Step 2: Extract session cookie
    const headers = loginResponse.getAllHeaders();
    let sessionCookie = null;

    if (headers['Set-Cookie']) {
      const cookies = Array.isArray(headers['Set-Cookie']) ? headers['Set-Cookie'] : [headers['Set-Cookie']];

      for (const cookie of cookies) {
        if (cookie && cookie.includes('B1SESSION')) {
          sessionCookie = cookie.split(';')[0].trim();
          break;
        }
      }
    }

    if (!sessionCookie) {
      throw new Error('No session cookie found in login response');
    }

    Logger.log('Session cookie extracted successfully');

    // Step 3: Fetch ALL business partners in Management Group (paginated)
    Logger.log('Starting paginated business partners lookup...');
    let businessPartners = [];

    const businessPartnersOptions = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    let skip = 0;
    const pageSize = 20;
    let totalRecords = 0;
    let hasMoreRecords = true;

    // Paginate through all business partners in Management Group
    while (hasMoreRecords) {
      const paginatedUrl = `${config.SAP_BASE_URL}/BusinessPartners?$filter=U_CustomerGroup eq '1'&$select=CardCode,CardName,U_CustomerGroup,U_Customer&$top=${pageSize}&$skip=${skip}`;
      Logger.log(`Fetching business partners page: skip=${skip}, top=${pageSize}`);

      const response = UrlFetchApp.fetch(paginatedUrl, businessPartnersOptions);
      const responseCode = response.getResponseCode();

      if (responseCode === 200) {
        const data = JSON.parse(response.getContentText());
        const recordsInPage = data.value ? data.value.length : 0;

        Logger.log(`Page ${Math.floor(skip / pageSize) + 1}: Retrieved ${recordsInPage} business partners`);

        if (recordsInPage > 0) {
          businessPartners = businessPartners.concat(data.value);
          totalRecords += recordsInPage;

          // Check if we should continue
          if (recordsInPage < pageSize) {
            hasMoreRecords = false;
            Logger.log(`Last page reached (${recordsInPage} < ${pageSize} records)`);
          } else {
            skip += pageSize;
          }
        } else {
          hasMoreRecords = false;
          Logger.log(`No records in page, stopping pagination`);
        }
      } else {
        const errorText = response.getContentText();
        Logger.log(`Business Partners page ${Math.floor(skip / pageSize) + 1} failed: ${responseCode}. ${errorText}`);
        throw new Error(`Business Partners fetch failed: ${responseCode}. ${errorText}`);
      }

      // Safety check to prevent infinite loops
      if (skip > 1000) {
        Logger.log(`Safety limit reached (skip > 1000), stopping pagination`);
        hasMoreRecords = false;
      }
    }

    Logger.log(`Completed business partners lookup: ${totalRecords} total records with U_CustomerGroup = '1' (Management Group)`);

    // Debug: Show sample business partners being processed
    if (businessPartners.length > 0) {
      Logger.log('Sample Management Group customers:');
      businessPartners.slice(0, 5).forEach(bp => {
        Logger.log(`  ${bp.CardCode} - ${bp.CardName} (Group: ${bp.U_CustomerGroup}, Customer: ${bp.U_Customer})`);
      });
    }

    // Step 4: Debug - List all user-defined tables first
    Logger.log('=== DEBUGGING USER-DEFINED TABLES ===');
    try {
      listUserDefinedTables(sessionCookie);
    } catch (debugError) {
      Logger.log('Failed to list user-defined tables: ' + debugError.toString());
    }

    // Step 5: Get lookup tables
    let customerLookup = {};
    let customerGroupLookup = {};

    try {
      customerLookup = getCustomerLookup(sessionCookie);
      customerGroupLookup = getCustomerGroupLookup(sessionCookie);
      Logger.log('Successfully retrieved customer and customer group lookup tables');
    } catch (lookupError) {
      Logger.log('Failed to get lookup tables, proceeding without them: ' + lookupError.toString());
    }

    // Step 6: For each business partner, get their order history
    const inactiveCustomers = [];
    let processedCount = 0;

    for (const businessPartner of businessPartners) {
      processedCount++;

      if (processedCount % 10 === 0) {
        Logger.log(`Processed ${processedCount}/${businessPartners.length} business partners...`);
      }

      try {
        // Get last order info and total sales for past 2 years
        const customerOrderInfo = getCustomerOrderHistory(sessionCookie, businessPartner.CardCode, cutoffDate, salesPeriodStart);

        // If customer hasn't ordered since cutoff date, add to inactive list
        if (!customerOrderInfo.hasRecentOrders) {
          const inactiveCustomer = {
            CardCode: businessPartner.CardCode,
            CardName: businessPartner.CardName,
            U_CustomerGroup: businessPartner.U_CustomerGroup,
            U_Customer: businessPartner.U_Customer,
            LastOrderDate: customerOrderInfo.lastOrderDate,
            LastOrderAmount: customerOrderInfo.lastOrderAmount,
            SalesLast2Years: customerOrderInfo.salesLast2Years,
            SalesLast3Years: customerOrderInfo.salesLast3Years,
            LifetimeSales: customerOrderInfo.lifetimeSales
          };

          Logger.log(`INACTIVE: ${businessPartner.CardCode} - Last order: ${customerOrderInfo.lastOrderDate || 'Never'}, Sales 2yr: $${customerOrderInfo.salesLast2Years}, 3yr: $${customerOrderInfo.salesLast3Years}, Lifetime: $${customerOrderInfo.lifetimeSales}`);
          inactiveCustomers.push(inactiveCustomer);
        } else {
          Logger.log(`ACTIVE: ${businessPartner.CardCode} - Last order: ${customerOrderInfo.lastOrderDate}, Sales 2yr: $${customerOrderInfo.salesLast2Years}, 3yr: $${customerOrderInfo.salesLast3Years}, Lifetime: $${customerOrderInfo.lifetimeSales}`);
        }
      } catch (customerError) {
        Logger.log(`Error processing customer ${businessPartner.CardCode}: ${customerError.toString()}`);
        // Continue with other customers
      }
    }

    // Step 5: Logout
    try {
      const logoutOptions = {
        'method': 'POST',
        'headers': { 'Cookie': sessionCookie },
        'muteHttpExceptions': true
      };
      UrlFetchApp.fetch(`${config.SAP_BASE_URL}/Logout`, logoutOptions);
    } catch (logoutError) {
      Logger.log('Logout error (ignored): ' + logoutError.toString());
    }

    Logger.log(`Successfully identified ${inactiveCustomers.length} inactive customers from ${businessPartners.length} total Management Group customers`);

    // Return structured response like other SAP functions
    return {
      customers: inactiveCustomers,
      customerLookup: customerLookup,
      customerGroupLookup: customerGroupLookup,
      totalManagementGroupCustomers: businessPartners.length,
      inactiveCustomersCount: inactiveCustomers.length,
      cutoffDate: cutoffDate,
      salesPeriodStart: salesPeriodStart
    };

  } catch (error) {
    Logger.log('Inactive customers fetch error: ' + error.toString());
    throw error;
  }
}

/**
 * Get customer lookup table from U_CF_Customer User Defined Table
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Customer lookup object mapping codes to names
 */
function getCustomerLookup(sessionCookie) {
  try {
    Logger.log('Starting paginated customer lookup...');
    const customerLookup = {};

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    let skip = 0;
    const pageSize = 20;
    let totalRecords = 0;
    let hasMoreRecords = true;

    // Paginate through all customers (like salespeople lookup)
    while (hasMoreRecords) {
      const customerUrl = `${getSAPConfig().SAP_BASE_URL}/U_CF_CUSTOMER?$top=${pageSize}&$skip=${skip}`;
      Logger.log(`Fetching customers page: skip=${skip}, top=${pageSize}`);

      const response = UrlFetchApp.fetch(customerUrl, options);
      const responseCode = response.getResponseCode();

      if (responseCode === 200) {
        const data = JSON.parse(response.getContentText());
        const recordsInPage = data.value ? data.value.length : 0;

        Logger.log(`Page ${Math.floor(skip / pageSize) + 1}: Retrieved ${recordsInPage} records`);

        if (recordsInPage > 0) {
          // Process the customers in this page
          data.value.forEach(customer => {
            const code = customer.Code;
            const name = customer.Name;

            if (code && name && name !== "Please select one" && code !== "-1") {
              customerLookup[code] = name;
              customerLookup[String(code)] = name;

              // Debug logging for customer 305
              if (String(code) === '305') {
                Logger.log(`FOUND customer 305: Code="${code}", Name="${name}"`);
              }
            }
          });

          totalRecords += recordsInPage;

          // Check if we should continue (if we got less than pageSize, we're done)
          if (recordsInPage < pageSize) {
            hasMoreRecords = false;
            Logger.log(`Last page reached (${recordsInPage} < ${pageSize} records)`);
          } else {
            skip += pageSize;
          }
        } else {
          hasMoreRecords = false;
          Logger.log(`No records in page, stopping pagination`);
        }
      } else {
        Logger.log(`Customer request failed with status ${responseCode}: ${response.getContentText()}`);
        hasMoreRecords = false;
      }

      // Safety check to prevent infinite loops
      if (skip > 1000) {
        Logger.log(`Safety limit reached (skip > 1000), stopping pagination`);
        hasMoreRecords = false;
      }
    }

    Logger.log(`Completed customer lookup: ${totalRecords} total records, ${Object.keys(customerLookup).length} valid mappings`);

    // Check if customer 305 was found
    if (customerLookup['305']) {
      Logger.log(`✅ Customer 305 found: "${customerLookup['305']}"`);
    } else {
      Logger.log(`❌ Customer 305 not found in lookup`);
    }

    return customerLookup;

  } catch (error) {
    Logger.log(`Error fetching customer lookup: ${error.toString()}`);
  }

  return {}; // Return empty object if lookup fails
}

/**
 * Debug function to list all available user-defined tables
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Array} Array of available user-defined table names
 */
function listUserDefinedTables(sessionCookie) {
  try {
    Logger.log('Starting paginated user-defined tables lookup...');
    let allTables = [];

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    let skip = 0;
    const pageSize = 20;
    let hasMoreRecords = true;

    // Paginate through all user-defined tables
    while (hasMoreRecords) {
      const userTablesUrl = `${getSAPConfig().SAP_BASE_URL}/UserTablesMD?$top=${pageSize}&$skip=${skip}`;
      Logger.log(`Fetching user tables page: skip=${skip}, top=${pageSize}`);

      const response = UrlFetchApp.fetch(userTablesUrl, options);
      const responseCode = response.getResponseCode();

      if (responseCode === 200) {
        const data = JSON.parse(response.getContentText());
        const recordsInPage = data.value ? data.value.length : 0;

        if (recordsInPage > 0) {
          allTables = allTables.concat(data.value);

          // Check if we should continue
          if (recordsInPage < pageSize) {
            hasMoreRecords = false;
          } else {
            skip += pageSize;
          }
        } else {
          hasMoreRecords = false;
        }
      } else {
        Logger.log(`User tables request failed with status ${responseCode}: ${response.getContentText()}`);
        hasMoreRecords = false;
      }

      // Safety check
      if (skip > 1000) {
        hasMoreRecords = false;
      }
    }

    Logger.log(`Found ${allTables.length} total user-defined tables:`);

    // Look for CF tables specifically
    const cfTables = allTables.filter(table =>
      table.TableName.toLowerCase().includes('cf_') ||
      table.TableName.toLowerCase().startsWith('cf')
    );

    if (cfTables.length > 0) {
      Logger.log('=== CF TABLES FOUND ===');
      cfTables.forEach(table => {
        Logger.log(`  *** ${table.TableName} - ${table.TableDescription} ***`);
      });
    }

    // Look for customer-related tables
    const customerTables = allTables.filter(table =>
      table.TableName.toLowerCase().includes('customer') ||
      table.TableDescription.toLowerCase().includes('customer')
    );

    if (customerTables.length > 0) {
      Logger.log('=== CUSTOMER-RELATED TABLES FOUND ===');
      customerTables.forEach(table => {
        Logger.log(`  *** ${table.TableName} - ${table.TableDescription} ***`);
      });
    }

    return allTables;
  } catch (error) {
    Logger.log(`Error fetching user-defined tables: ${error.toString()}`);
  }

  return [];
}

/**
 * Get customer group lookup table - tries to get from user defined field values
 * @param {string} sessionCookie - The authenticated session cookie
 * @returns {Object} Customer group lookup object mapping codes to names
 */
function getCustomerGroupLookup(sessionCookie) {
  try {
    // Try to get customer group lookup from UserFieldsMD for business partners
    const url = `${getSAPConfig().SAP_BASE_URL}/UserFieldsMD?$filter=Name eq 'CustomerGroup' and TableName eq 'OCRD'`;
    Logger.log(`Fetching customer group lookup from: ${url}`);

    const options = {
      'method': 'GET',
      'headers': {
        'Cookie': sessionCookie,
        'Content-Type': 'application/json'
      },
      'muteHttpExceptions': true
    };

    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();

    if (responseCode === 200) {
      const data = JSON.parse(response.getContentText());
      const customerGroupLookup = {};

      if (data.value && data.value.length > 0) {
        let foundMappings = 0;
        data.value.forEach(item => {
          if (item.ValidValuesMD && Array.isArray(item.ValidValuesMD)) {
            item.ValidValuesMD.forEach(validValue => {
              const vCode = validValue.Value;
              const vName = validValue.Description;
              if (vCode && vName && vCode !== vName) {
                customerGroupLookup[vCode] = vName;
                foundMappings++;
              }
            });
          }
        });

        if (foundMappings > 0) {
          Logger.log(`Successfully loaded ${foundMappings} customer group mappings`);
          return customerGroupLookup;
        }
      }
    } else {
      Logger.log(`Customer group lookup request failed with status ${responseCode}`);
    }
  } catch (error) {
    Logger.log(`Error fetching customer group lookup: ${error.toString()}`);
  }

  // If lookup fails, create a fallback mapping
  Logger.log('Customer group lookup failed, using fallback mapping');
  return {
    '1': 'Management Group'
  };
}

/**
 * Helper function to get order history for a specific customer
 * @param {string} sessionCookie - The authenticated session cookie
 * @param {string} cardCode - The customer's CardCode
 * @param {string} cutoffDate - Date in YYYY-MM-DD format (orders before this indicate inactive)
 * @param {string} salesPeriodStart - Date in YYYY-MM-DD format (start of 2-year sales period - now only used for 2-year sales calc)
 * @returns {Object} Object with order history information
 */
function getCustomerOrderHistory(sessionCookie, cardCode, cutoffDate, salesPeriodStart) {
  const config = getSAPConfig();

  // Get ALL orders for lifetime sales AND last order date
  const allOrdersUrl = `${config.SAP_BASE_URL}/Orders?$filter=CardCode eq '${cardCode}'&$select=DocDate,DocTotal&$orderby=DocDate desc`;

  const options = {
    'method': 'GET',
    'headers': {
      'Cookie': sessionCookie,
      'Content-Type': 'application/json'
    },
    'muteHttpExceptions': true
  };

  try {
    let hasRecentOrders = false;
    let lastOrderDate = null;
    let lastOrderAmount = 0;
    let salesLast2Years = 0;
    let salesLast3Years = 0;
    let lifetimeSales = 0;

    // Get ALL orders (for lifetime sales, last order date, and period calculations)
    const allOrdersResponse = UrlFetchApp.fetch(allOrdersUrl, options);

    if (allOrdersResponse.getResponseCode() === 200) {
      const allOrdersData = JSON.parse(allOrdersResponse.getContentText());
      const allOrders = allOrdersData.value || [];

      if (allOrders.length > 0) {
        // Calculate lifetime sales from ALL orders
        lifetimeSales = allOrders.reduce((total, order) => total + (order.DocTotal || 0), 0);

        // Get the most recent order (first in DESC ordered list)
        const mostRecentOrder = allOrders[0];
        lastOrderDate = mostRecentOrder.DocDate;
        lastOrderAmount = mostRecentOrder.DocTotal || 0;

        // Check if most recent order is after cutoff date (ONLY criteria for inactive determination)
        if (new Date(lastOrderDate) >= new Date(cutoffDate)) {
          hasRecentOrders = true;
        }

        // Calculate 2-year sales (informational only - not used for filtering)
        const twoYearsAgoDate = new Date(salesPeriodStart);
        salesLast2Years = allOrders
          .filter(order => new Date(order.DocDate) >= twoYearsAgoDate)
          .reduce((total, order) => total + (order.DocTotal || 0), 0);

        // Calculate 3-year sales (informational only)
        const threeYearsAgo = new Date();
        threeYearsAgo.setFullYear(threeYearsAgo.getFullYear() - 3);
        salesLast3Years = allOrders
          .filter(order => new Date(order.DocDate) >= threeYearsAgo)
          .reduce((total, order) => total + (order.DocTotal || 0), 0);
      }
    } else {
      Logger.log(`All orders query failed for customer ${cardCode}: ${allOrdersResponse.getResponseCode()}`);
    }

    return {
      hasRecentOrders: hasRecentOrders,
      lastOrderDate: lastOrderDate,
      lastOrderAmount: lastOrderAmount,
      salesLast2Years: salesLast2Years,
      salesLast3Years: salesLast3Years,
      lifetimeSales: lifetimeSales
    };

  } catch (error) {
    Logger.log(`Error fetching order history for customer ${cardCode}: ${error.toString()}`);
    return {
      hasRecentOrders: false,
      lastOrderDate: null,
      lastOrderAmount: 0,
      salesLast2Years: 0,
      salesLast3Years: 0,
      lifetimeSales: 0
    };
  }
}