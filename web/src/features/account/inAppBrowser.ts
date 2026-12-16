// Google does not allow signing in inside another app's browser, such as a
// chat app's (#325). There, the app suggests opening the page in Safari or
// Chrome instead of starting a sign-in that Google would refuse.

const IN_APP_BROWSERS = [
  /FBAN|FBAV|FB_IAB/, // Facebook and Messenger
  /Instagram/,
  /MicroMessenger/, // WeChat
  /\bLine\//,
  /KAKAOTALK/,
  /WhatsApp/,
  /Snapchat/,
  /TikTok|musical_ly|BytedanceWebview/,
  /LinkedInApp/,
  /; wv\)/, // any Android app's web view
]

export function isInAppBrowser(userAgent: string): boolean {
  return IN_APP_BROWSERS.some((pattern) => pattern.test(userAgent))
}
