import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.js'; 

const app = express();
const PORT = 5000;

app.use(cors());

app.use(express.json());

app.use('/api', apiRoutes);


app.listen(PORT, () => {
    console.log(`Backend server is running on http://localhost:${PORT}`);
    if (process.env.USE_LOCAL_SECRETS === 'true') {
        console.log("    Running in LOCAL TEST mode. Using local_secrets.json for authentication.");
    } else {
        console.log("   Running in PRODUCTION mode. Using AWS Secrets Manager for authentication.");
    }
});
