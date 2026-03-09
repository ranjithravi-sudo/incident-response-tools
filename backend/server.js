require('dotenv').config();
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const cors = require('cors');
const cron = require('node-cron');
const incidentsRouter = require('./routes/incidents');
const teamsRouter = require('./routes/teams');
const escalationRulesRouter = require('./routes/escalationRules');
const timelineRouter = require('./routes/timeline');
const rcaRouter = require('./routes/rca');
const communicationTemplatesRouter = require('./routes/communicationTemplates');
const pirRouter = require('./routes/pir');
const { runSlaChecks } = require('./services/escalation');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || '*', methods: ['GET', 'POST'] },
});
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.set('io', io);

app.use('/api/incidents', incidentsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/escalation-rules', escalationRulesRouter);
app.use('/api/timeline', timelineRouter);
app.use('/api/rca', rcaRouter);
app.use('/api/communication-templates', communicationTemplatesRouter);
app.use('/api/pir', pirRouter);

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/config', (req, res) => {
  const protocol = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  res.json({ socketUrl: `${protocol}://${host}` });
});

io.on('connection', (socket) => {
  socket.on('subscribe_incident', (id) => {
    socket.join(`incident:${id}`);
  });
  socket.on('unsubscribe_incident', (id) => {
    socket.leave(`incident:${id}`);
  });
});

// Run SLA escalation check every 2 minutes
cron.schedule('*/2 * * * *', () => {
  runSlaChecks().catch((err) => console.error('SLA check error:', err.message));
});

server.listen(PORT, () => {
  console.log(`Incident Response API running on http://localhost:${PORT}`);
});

module.exports = { app, server, io };
