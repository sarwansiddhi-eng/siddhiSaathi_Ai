// Delivery layer for reminders and alerts.
//
// IMPORTANT: out of the box this only LOGS. Nothing is sent to a phone. To deliver real
// notifications, plug a provider into `deliver()` below, e.g.
//   - Firebase Cloud Messaging / OneSignal (push)
//   - Twilio / MSG91 (SMS, WhatsApp)
//   - Nodemailer / SendGrid (email)
// and store the recipient's device token / phone on the User document.
export const deliver = async ({ recipientUserId, title, body, type }) => {
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[notify:${type}] -> user ${recipientUserId}: ${title}${body ? ` - ${body}` : ''}`);
  }
  return { delivered: false, provider: 'none' };
};

export const notifyEmergency = async (alert, patientUser) =>
  deliver({
    recipientUserId: alert.caregiver,
    type: 'emergency',
    title: `Emergency alert from ${patientUser?.name || 'your patient'}`,
    body: alert.message
  });
