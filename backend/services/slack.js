const { WebClient } = require('@slack/web-api');

let slackClient = null;
if (process.env.SLACK_BOT_TOKEN) {
  slackClient = new WebClient(process.env.SLACK_BOT_TOKEN);
}

const CHANNEL = process.env.SLACK_CHANNEL_ID || '';

async function notifySlack(message, blocks = null, channel = CHANNEL) {
  if (!slackClient || !channel) return;
  try {
    await slackClient.chat.postMessage({
      channel,
      text: message,
      ...(blocks && { blocks }),
    });
  } catch (err) {
    console.error('Slack notification failed:', err.message);
  }
}

async function createWarRoomChannel(incident, teamName) {
  if (!slackClient || !['P0', 'P1'].includes(incident.severity)) return null;
  try {
    const channelName = `incident-${incident.severity.toLowerCase()}-${incident.id.slice(0, 8)}`
      .replace(/-/g, '_')
      .slice(0, 80);
    const result = await slackClient.conversations.create({
      name: channelName,
      is_private: false,
    });
    const channelId = result.channel?.id;
    if (channelId) {
      const text = `:rotating_light: *War room* for *${incident.severity}* incident: ${incident.title}\nAssigned to: ${teamName}\nReported: ${new Date(incident.reported_at).toISOString()}`;
      await notifySlack(text, null, channelId);
    }
    return channelId || null;
  } catch (err) {
    console.error('Slack war room creation failed:', err.message);
    return null;
  }
}

async function notifyNewIncident(incident, teamName) {
  const text = `:rotating_light: New *${incident.severity}* incident: ${incident.title}\nAssigned to: ${teamName}`;
  await notifySlack(text);
}

async function notifyStatusChange(incident, oldStatus, teamName) {
  const text = `Incident *${incident.title}* (${incident.severity}) status: ${oldStatus} → ${incident.status}\nTeam: ${teamName}`;
  await notifySlack(text);
  if (incident.war_room_channel_id) {
    await notifySlack(text, null, incident.war_room_channel_id);
  }
}

async function notifyEscalation(incident, teamName) {
  const text = `:warning: *SLA breach* – Incident *${incident.title}* (${incident.severity}) escalated.\nAssigned to: ${teamName}`;
  await notifySlack(text);
  if (incident.war_room_channel_id) {
    await notifySlack(text, null, incident.war_room_channel_id);
  }
}

module.exports = { notifyNewIncident, notifyStatusChange, notifyEscalation, createWarRoomChannel, notifySlack };
