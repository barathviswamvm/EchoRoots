export function openTomorrow() {
  try {
    sessionStorage.setItem("amma:open-tomorrow", "1");
  } catch {}
  location.hash = "beside";
  window.dispatchEvent(new Event("amma:tomorrow"));
}
