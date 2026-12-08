const iframe = document.getElementById("targetx-form");

function waitForGaIds(timeoutMs = 2000) {
  const currentIds = window.__gaIds;

  // If the IDs are already available, use them without waiting.
  if (currentIds?.clientId || currentIds?.sessionId) {
    return Promise.resolve(currentIds);
  }

  return new Promise((resolve) => {
    let settled = false;

    function finish(ids) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      window.removeEventListener("ga-ids-ready", handleGaIds);
      resolve(ids || window.__gaIds || {});
    }

    function handleGaIds(event) {
      finish(event.detail);
    }

    window.addEventListener("ga-ids-ready", handleGaIds, { once: true });

    const timer = setTimeout(() => {
      // Check again in case GTM set the global but the event was missed.
      finish(window.__gaIds);
    }, timeoutMs);

    // Check again after attaching the listener to cover an update
    // between the initial check and listener registration.
    if (window.__gaIds?.clientId || window.__gaIds?.sessionId) {
      finish(window.__gaIds);
    }
  });
}

function appendTargetXParam(baseUrl, key, value) {
  if (!value) return baseUrl;

  const encodedParam = `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
  const hashIndex = baseUrl.indexOf("#");

  if (hashIndex !== -1) {
    // TargetX routing parameters belong after the hash.
    const beforeHash = baseUrl.slice(0, hashIndex);
    const hash = baseUrl.slice(hashIndex + 1);
    const separator = hash.includes("?") ? "&" : "?";

    return `${beforeHash}#${hash}${separator}${encodedParam}`;
  }

  // For URLs without a hash, add the parameter as a normal query parameter.
  const separator = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${separator}${encodedParam}`;
}

async function loadTargetXIframe() {
  if (!iframe) return;

  const baseUrl = iframe.getAttribute("data-src");
  if (!baseUrl) return;

  const urlParams = new URLSearchParams(window.location.search);
  const campaignValue = urlParams.get("utm_campaign");

  const gaIds = await waitForGaIds(2000);

  let finalUrl = baseUrl;

  // txf1: utm_campaign
  finalUrl = appendTargetXParam(finalUrl, "txf1", campaignValue);

  // txf2: GA client ID
  finalUrl = appendTargetXParam(finalUrl, "txf2", gaIds?.clientId);

  // txf3: GA session ID
  finalUrl = appendTargetXParam(finalUrl, "txf3", gaIds?.sessionId);

  iframe.src = finalUrl;
}

export default loadTargetXIframe;
