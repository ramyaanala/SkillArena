const mongoose = require('mongoose');

/**
 * Check if a session ID is still active in the MongoDB session store
 */
const isSessionActive = async (sessionId) => {
  if (!sessionId) return false;
  try {
    const sessionCollection = mongoose.connection.collection('sessions');
    const sessionDoc = await sessionCollection.findOne({ _id: sessionId });
    if (!sessionDoc) return false;

    // Check if expired
    if (sessionDoc.expires && new Date(sessionDoc.expires) < new Date()) {
      return false;
    }
    return true;
  } catch (error) {
    console.error('Error checking active session:', error);
    return false;
  }
};

/**
 * Destroy all prior sessions for a user or a specific session ID
 */
const invalidateUserSessions = async (userId, exceptSessionId = null) => {
  try {
    const sessionCollection = mongoose.connection.collection('sessions');
    if (!sessionCollection) return;

    // Remove any session where session data contains the user id (except current)
    const userIdString = userId.toString();
    const cursor = sessionCollection.find();
    
    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      if (exceptSessionId && doc._id === exceptSessionId) {
        continue;
      }

      // Check if session JSON string contains userId
      if (doc.session && doc.session.includes(userIdString)) {
        await sessionCollection.deleteOne({ _id: doc._id });
      }
    }
  } catch (error) {
    console.error('Error invalidating user sessions:', error);
  }
};

/**
 * Format user-agent into a friendly device name (e.g. "Chrome on Windows")
 */
const getDeviceFromUserAgent = (userAgent = '') => {
  if (!userAgent) return 'Web Browser';
  let browser = 'Browser';
  let os = 'Device';

  if (userAgent.includes('Firefox')) browser = 'Firefox';
  else if (userAgent.includes('Chrome')) browser = 'Chrome';
  else if (userAgent.includes('Safari')) browser = 'Safari';
  else if (userAgent.includes('Edge')) browser = 'Edge';

  if (userAgent.includes('Windows')) os = 'Windows';
  else if (userAgent.includes('Macintosh')) os = 'Mac';
  else if (userAgent.includes('Linux')) os = 'Linux';
  else if (userAgent.includes('Android')) os = 'Android';
  else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS';

  return `${browser} on ${os}`;
};

module.exports = {
  isSessionActive,
  invalidateUserSessions,
  getDeviceFromUserAgent,
};
