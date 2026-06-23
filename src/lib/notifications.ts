export type OtpMessage = {
  channel: 'sms' | 'email';
  identifier: string;
  code: string;
  expiresInMinutes: number;
  logCode?: boolean;
};

export async function sendOtp(message: OtpMessage) {
  if (message.logCode) {
    if (message.channel === 'sms') {
      console.info(`Mock SMS OTP for ${message.identifier}: ${message.code}`);
    } else {
      console.info(`Mock email OTP for ${message.identifier}: ${message.code}`);
    }
  }

  return {
    provider: 'mock',
    accepted: true
  };
}
