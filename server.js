import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ mesej: 'Hai! Dapur Microservice SEREPOS sudah hidup!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server jalan!'));
