import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';
import { loadEngine, startEngine } from './simulator/engine.js';
await mongoose.connect(config.mongoUri);
await mongoose.syncIndexes();
await loadEngine();
app.listen(config.port, () => console.log(`API on port ${config.port}`));
startEngine(config.interval);
