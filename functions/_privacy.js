// Sentry copies request headers into its reports. Those hold officers' sign-in tokens and visitors' internet
// addresses, and the survey is anonymous, so only the method and address of the page are kept.
export function stripRequest(event) {
  if (event.request) {
    const { method, url } = event.request;
    event.request = { method, url: url?.split("?")[0] };
  }
  delete event.user;
  return event;
}
