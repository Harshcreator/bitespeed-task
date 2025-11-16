const express = require('express');
import dotenv from 'dotenv';
import { identifyContact } from './controllers/identifyController';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req: any, res: any) => {
  res.json({ 
    message: 'Bitespeed Identity Reconciliation Service',
    version: '1.0.0',
    endpoints: {
      identify: 'POST /identify'
    }
  });
});

app.post('/identify', identifyContact);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
