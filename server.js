const express = require('express');
const soap = require('soap');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8080;

// 1. MySQL Connection Pool (override via env vars; defaults keep the POC running)
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'admin211!',
    database: process.env.DB_NAME || 'school_db',
    waitForConnections: true,
    connectionLimit: 10
});

// 2. SOAP service: names must match the WSDL (service > port > operation)
const serviceObject = {
    StudentMarkService: {
        StudentMarkPort: {
            getStudentMark: async function (args) {
                const requestedId = parseInt(args.studentId, 10);

                if (Number.isNaN(requestedId)) {
                    throw {
                        Fault: {
                            faultcode: 'soap:Client',
                            faultstring: 'studentId is missing or not a number'
                        }
                    };
                }

                try {
                    const [rows] = await pool.execute(
                        'SELECT name, mark FROM student WHERE student_id = ?',
                        [requestedId]
                    );

                    if (rows.length === 0) {
                        throw {
                            Fault: {
                                faultcode: 'soap:Client',
                                faultstring: `No student found with ID ${requestedId}`
                            }
                        };
                    }

                    const mark = parseFloat(rows[0].mark);
                    const name = rows[0].name;
                    if (Number.isNaN(mark)) {
                        throw {
                            Fault: {
                                faultcode: 'soap:Server',
                                faultstring: `Mark is empty for student ID ${requestedId}`
                            }
                        };
                    }

                    return { mark, name };

                } catch (err) {
                    if (err.Fault) throw err;

                    console.error('MySQL Error:', err.message);
                    throw {
                        Fault: {
                            faultcode: 'soap:Server',
                            faultstring: 'Database error while fetching mark.'
                        }
                    };
                }
            }
        }
    }
};

// 3. Load WSDL and start server
const wsdlPath = path.join(__dirname, 'StudentMarkService.wsdl');
const wsdlXml = fs.readFileSync(wsdlPath, 'utf8');

app.listen(PORT, () => {
    const wsdlRoute = '/ws/StudentMarkService';
    const server = soap.listen(app, wsdlRoute, serviceObject, wsdlXml, () => {
        console.log(`SOAP Server running at http://localhost:${PORT}${wsdlRoute}`);
        console.log(`WSDL: http://localhost:${PORT}${wsdlRoute}?wsdl`);
    });

    // Log SOAP traffic for debugging
    server.log = (type, data) => console.log(`[${type}]`, data);
});