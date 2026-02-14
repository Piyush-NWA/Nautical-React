import express from 'express';
import xlsx from 'xlsx';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const excelFilePath = path.join(__dirname, '..', '..', 'evaluations.xlsx');
const localSecretsPath = path.join(__dirname, '..', 'local_secrets.json');

// Import the AWS SDK client for Secrets Manager

// --- CONFIGURATION ---
// IMPORTANT: Make sure this secret name matches the one you created in AWS Secrets Manager.
const secretName = "NauticalMines/User/IdeaTester"; 
// IMPORTANT: Change this to your actual AWS region.
const awsRegion = "ap-south-1"; 
const client = new SecretsManagerClient({ region: awsRegion });

// --- API ENDPOINTS ---

/**
 * @route   POST /api/login
 * @desc    Authenticates a user against credentials stored in AWS Secrets Manager.
 * @access  Public
 */

// --- HELPER FUNCTION ---
// This function transforms a flat row from the Excel file into the nested state object the frontend expects.
const transformRecordToState = (record) => {
    const performanceParams = ["Thrust", "Overall Efficiency", "Max Vibration"];
    const qualityParams = ["Blade Weight", "Static Balanced", "Aesthetics"];
    const state = { performance: [], quality: [] };

    // Safely parse the evaluation status, handling 'N/A' or missing values.
    const parseEvaluation = (value) => (value === 'N/A' || value == null) ? null : value.toString().toLowerCase();

    performanceParams.forEach(name => {
        state.performance.push({
            name,
            value: record[`${name} Value`] || 0,
            benchmark: record[`${name} Benchmark`] || 0,
            evaluation: parseEvaluation(record[`${name} Evaluation`])
        });
    });

    qualityParams.forEach(name => {
        state.quality.push({
            name,
            value: record[`${name} Value`] || 0,
            benchmark: record[`${name} Benchmark`] || 0,
            evaluation: parseEvaluation(record[`${name} Evaluation`])
        });
    });
    return state;
};


// --- API ENDPOINTS ---

/**
 * @route   POST /api/login
 * @desc    Authenticates a user. Switches between local file and AWS based on the .env file.
 */
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required." });
    }

    // Check the environment variable to decide the authentication method.
    if (process.env.USE_LOCAL_SECRETS === 'true') {
        // --- LOCAL AUTHENTICATION (for testing) ---
        try {
            if (!fs.existsSync(localSecretsPath)) {
                return res.status(500).json({ message: "Local secrets file not found." });
            }
            const localSecrets = JSON.parse(fs.readFileSync(localSecretsPath, 'utf8'));
            const user = localSecrets.users[username];

            if (user && user.password === password) {
                res.status(200).json({ success: true, message: "Login successful (Local Test Mode)", companyName: user.companyName });
            } else {
                res.status(401).json({ success: false, message: "Invalid credentials (Local Test Mode)" });
            }
        } catch (error) {
            console.error("Local Secrets Error:", error);
            res.status(500).json({ message: "Local authentication service error." });
        }
    } else {
        // --- AWS AUTHENTICATION (for production) ---
        try {
            const command = new GetSecretValueCommand({ SecretId: secretName });
            const response = await client.send(command);
            const secret = JSON.parse(response.SecretString);

            if (secret.username === username && secret.password === password) {
                res.status(200).json({ success: true, message: "Login successful", companyName: secret.companyName });
            } else {
                res.status(401).json({ success: false, message: "Invalid credentials" });
            }
        } catch (error) {
            console.error("AWS Secrets Manager Error:", error);
            res.status(500).json({ message: "Authentication service error." });
        }
    }
});

/**
 * @route   POST /api/check-prop-id/:id
 * @desc    Checks if a prop ID exists and if the user is authorized to view it based on company name.
 */
router.post('/check-prop-id/:id', (req, res) => {
    try {
        const { id } = req.params;
        const { companyName } = req.body;

        if (!companyName) {
            return res.status(400).json({ message: "Company name is required for authorization." });
        }
        if (!fs.existsSync(excelFilePath)) {
            // This is a special case: if the file doesn't exist, we can't check, but we should let the user create the first entry.
            // We authorize it but note that it doesn't exist yet. The save endpoint will create the file.
            return res.status(200).json({ exists: false, authorized: true, message: "Evaluation file not found. Ready to create first entry." });
        }

        const workbook = xlsx.readFile(excelFilePath);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = xlsx.utils.sheet_to_json(worksheet);

        const propRecord = data.find(row => row.ID && row.ID.toString().toLowerCase() === id.toLowerCase());

        if (!propRecord) {
            return res.status(200).json({ exists: false, authorized: true, message: "Propeller ID not found. Ready to create first entry." });
        }

        if (propRecord["Company Name"] && propRecord["Company Name"].toLowerCase() === companyName.toLowerCase()) {
            return res.status(200).json({ exists: true, authorized: true, message: "Access granted." });
        } else {
            return res.status(200).json({ exists: true, authorized: false, message: "You are not authorized to view this propeller." });
        }
    } catch (error) {
        console.error('Error checking Prop ID:', error);
        res.status(500).json({ message: 'Failed to check Prop ID.', error: error.message });
    }
});

/**
 * @route   GET /api/prop-data/:id
 * @desc    Fetches the most recent evaluation data for a given prop ID to pre-fill the dashboard.
 */
router.get('/prop-data/:id', (req, res) => {
    try {
        const { id } = req.params;
        if (!fs.existsSync(excelFilePath)) {
            return res.status(200).json({ found: false, message: "Evaluation file not found." });
        }

        const workbook = xlsx.readFile(excelFilePath);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = xlsx.utils.sheet_to_json(worksheet);

        // Find all records for the ID and get the last one (most recent).
        const matchingRecords = data.filter(row => row.ID && row.ID.toString().toLowerCase() === id.toLowerCase());

        if (matchingRecords.length === 0) {
            return res.status(200).json({ found: false, message: "No previous records found for this ID." });
        }

        const latestRecord = matchingRecords[matchingRecords.length - 1];
        const formattedData = transformRecordToState(latestRecord);
        res.status(200).json({ found: true, data: formattedData });
    } catch (error) {
        console.error('Error fetching Prop ID data:', error);
        res.status(500).json({ message: 'Failed to fetch Prop ID data.', error: error.message });
    }
});

/**
 * @route   POST /api/save-data
 * @desc    Saves a new evaluation record by ALWAYS appending it to the Excel file for historical tracking.
 */
router.post('/save-data', (req, res) => {
    try {
        const { details, performance, quality } = req.body;
        const allParams = [...performance, ...quality];
        const headers = ['ID', 'Company Name', 'Series', 'Shipping Date', 'Last Updated Timestamp', ...allParams.flatMap(p => [`${p.name} Value`, `${p.name} Benchmark`, `${p.name} Evaluation`])];
        const newRowData = [details.id, details.companyName, details.series, details.shippingDate, new Date().toISOString(), ...allParams.flatMap(p => [p.value, p.benchmark, p.evaluation || 'N/A'])];
        
        let workbook;
        let worksheet;

        if (fs.existsSync(excelFilePath)) {
            // If file exists, read it and append the new row.
            workbook = xlsx.readFile(excelFilePath);
            worksheet = workbook.Sheets[workbook.SheetNames[0]];
            xlsx.utils.sheet_add_aoa(worksheet, [newRowData], { origin: -1 }); // -1 appends to the end
        } else {
            // If file does not exist, create a new one with headers.
            workbook = xlsx.utils.book_new();
            worksheet = xlsx.utils.aoa_to_sheet([headers, newRowData]);
            xlsx.utils.book_append_sheet(workbook, worksheet, 'Evaluations');
        }

        xlsx.writeFile(workbook, excelFilePath);
        res.status(200).json({ message: `Evaluation for ${details.id} saved successfully!` });
    } catch (error) {
        console.error('Error saving data to Excel:', error);
        res.status(500).json({ message: 'Failed to save data.', error: error.message });
    }
});



export default router;



