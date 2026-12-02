const soap = require('soap');

const wsdlUrl = 'http://localhost:8080/ws/StudentMarkService?wsdl';

async function fetchStudentMark(studentId) {
    let client;
    try {
        client = await soap.createClientAsync(wsdlUrl, {
            endpoint: 'http://localhost:8080/ws/StudentMarkService'
        });

        // Shows service > port > operations the client actually parsed
       // console.log('WSDL describe():', JSON.stringify(client.describe(), null, 2));

        const [result] = await client.getStudentMarkAsync({ studentId });

        console.log(`Student ID: ${studentId}`);
        console.log(`Fetched Mark: ${result.name} : ${result.mark}`);
    } catch (err) {
        const fault = err.root && err.root.Envelope && err.root.Envelope.Body && err.root.Envelope.Body.Fault;
        if (fault) {
            console.error('SOAP Fault:', fault.faultstring || (fault.Reason && fault.Reason.Text));
        } else {
            console.error('Error calling SOAP service:', err.message);
        }
        if (client && client.lastRequest) console.error('Last request:', client.lastRequest);
    }
}

fetchStudentMark(101);
fetchStudentMark(102);
fetchStudentMark(103);
