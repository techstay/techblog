var fuse;
var showButton = document.getElementById("search-button");
var showButtonMobile = document.getElementById("search-button-mobile");
var hideButton = document.getElementById("close-search-button");
var wrapper = document.getElementById("search-wrapper");
var modal = document.getElementById("search-modal");
var input = document.getElementById("search-query");
var output = document.getElementById("search-results");
var first = output.firstChild;
var last = output.lastChild;
var searchVisible = false;
var indexed = false;
var hasResults = false;
var previouslyFocused = null;
var searchTimer = null;
var latestQuerySeq = 0;

const ALGOLIA_APP_ID = "J6WF4RULX3";
const ALGOLIA_SEARCH_KEY = "459d08b3c8c0e7aed74bb0c611c6116a";

function getAlgoliaIndexName() {
  const lang = (document.documentElement.lang || "").toLowerCase();
  return lang.startsWith("zh") ? "index.zh-cn" : "index.en";
}

// Listen for events
showButton ? showButton.addEventListener("click", displaySearch) : null;
showButtonMobile ? showButtonMobile.addEventListener("click", displaySearch) : null;
hideButton.addEventListener("click", hideSearch);
wrapper.addEventListener("click", hideSearch);
modal.addEventListener("click", function (event) {
  event.stopPropagation();
  event.stopImmediatePropagation();
  return false;
});
const shortcutHint = document.getElementById("search-shortcut-hint");
if (shortcutHint && !/Mac|iPhone|iPad/.test(navigator.platform)) {
  shortcutHint.textContent = "Ctrl K";
}

document.addEventListener("keydown", function (event) {
  if (event.key == "/") {
    const active = document.activeElement;
    const tag = active.tagName;
    const isInputField = tag === "INPUT" || tag === "TEXTAREA" || active.isContentEditable;

    if (!searchVisible && !isInputField) {
      event.preventDefault();
      displaySearch();
    }
  }

  if (event.key && event.key.toLowerCase() == "k" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (searchVisible) {
      hideSearch();
    } else {
      displaySearch();
    }
  }

  if (event.key == "Escape") {
    hideSearch();
  }

  if (event.key == "Tab" && searchVisible) {
    var focusable = modal.querySelectorAll('a[href], button, input, [tabindex="0"]');
    if (focusable.length > 0) {
      var firstFocusable = focusable[0];
      var lastFocusable = focusable[focusable.length - 1];
      if (!modal.contains(document.activeElement)) {
        event.preventDefault();
        firstFocusable.focus();
      } else if (event.shiftKey && document.activeElement == firstFocusable) {
        event.preventDefault();
        lastFocusable.focus();
      } else if (!event.shiftKey && document.activeElement == lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    }
  }

  if (event.key == "ArrowDown") {
    if (searchVisible && hasResults) {
      event.preventDefault();
      if (document.activeElement == input) {
        first.focus();
      } else if (document.activeElement == last) {
        last.focus();
      } else {
        document.activeElement.parentElement.nextSibling.firstElementChild.focus();
      }
    }
  }

  if (event.key == "ArrowUp") {
    if (searchVisible && hasResults) {
      event.preventDefault();
      if (document.activeElement == input) {
        input.focus();
      } else if (document.activeElement == first) {
        input.focus();
      } else {
        document.activeElement.parentElement.previousSibling.firstElementChild.focus();
      }
    }
  }

  if (event.key == "Enter") {
    if (searchVisible && hasResults) {
      event.preventDefault();
      if (document.activeElement == input) {
        first.focus();
      } else {
        document.activeElement.click();
      }
    }
  }
});

input.addEventListener("input", function () {
  const term = this.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    executeQuery(term);
  }, 150);
});

function displaySearch() {
  if (!indexed) {
    buildIndex();
  }
  if (!searchVisible) {
    previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";
    wrapper.style.visibility = "visible";
    input.focus();
    searchVisible = true;
  }
}

function hideSearch() {
  if (searchVisible) {
    document.body.style.overflow = "visible";
    wrapper.style.visibility = "hidden";
    input.value = "";
    output.innerHTML = "";
    hasResults = false;
    if (previouslyFocused && typeof previouslyFocused.focus === "function" && document.contains(previouslyFocused)) {
      previouslyFocused.focus();
    } else if (document.activeElement) {
      document.activeElement.blur();
    }
    previouslyFocused = null;
    searchVisible = false;
  }
}

function fetchJSON(path, callback) {
  var httpRequest = new XMLHttpRequest();
  httpRequest.onreadystatechange = function () {
    if (httpRequest.readyState === 4 && httpRequest.status === 200) {
      var data = JSON.parse(httpRequest.responseText);
      if (callback) callback(data);
    }
  };
  httpRequest.open("GET", path);
  httpRequest.send();
}

function buildIndex() {
  var baseURL = wrapper.getAttribute("data-url");
  baseURL = baseURL.replace(/\/?$/, "/");
  fetchJSON(baseURL + "index.json", function (data) {
    var options = {
      shouldSort: true,
      ignoreLocation: true,
      threshold: 0.0,
      includeMatches: true,
      keys: [
        { name: "title", weight: 0.8 },
        { name: "section", weight: 0.2 },
        { name: "summary", weight: 0.6 },
        { name: "content", weight: 0.4 },
      ],
    };
    if (typeof Fuse !== "undefined") {
      fuse = new Fuse(data, options);
    }
    indexed = true;
  });
}

function escapeHTML(str) {
  var div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

function renderResults(items) {
  let resultsHTML = "";
  if (items.length > 0) {
    items.forEach(function (item) {
      var rawSummary = item.summary || "";
      var div = document.createElement("div");
      div.innerHTML = rawSummary;
      var plainSummary = div.textContent || div.innerText || "";
      var safeTitle = escapeHTML(item.title || "");
      var safeSection = escapeHTML(item.section || "");
      var safeDate = escapeHTML(item.date || "");
      var safeSummary = escapeHTML(plainSummary);

      var title = item.externalUrl
        ? safeTitle +
          '<span class="text-xs ml-2 align-center cursor-default text-neutral-400 dark:text-neutral-500">' +
          escapeHTML(item.externalUrl) +
          "</span>"
        : safeTitle;
      var linkconfig = item.externalUrl
        ? 'target="_blank" rel="noopener" href="' + escapeHTML(item.externalUrl) + '"'
        : 'href="' + escapeHTML(item.permalink || item.uri || "#") + '"';

      var metaParts = [];
      if (safeSection) metaParts.push(safeSection);
      if (safeDate) metaParts.push(safeDate);
      var metaHTML = metaParts.join('<span class="px-2 text-primary-500">&middot;</span>');

      resultsHTML += `<li class="mb-2">
        <a class="flex items-center px-3 py-2 rounded-md appearance-none bg-neutral-100 dark:bg-neutral-700 focus:bg-primary-100 hover:bg-primary-100 dark:hover:bg-primary-900 dark:focus:bg-primary-900 focus:outline-dotted focus:outline-transparent focus:outline-2"
        ${linkconfig} tabindex="0">
          <div class="grow">
            <div class="-mb-1 text-lg font-bold">${title}</div>
            <div class="text-sm text-neutral-500 dark:text-neutral-400">${metaHTML}</div>
            <div class="text-sm italic">${safeSummary}</div>
          </div>
          <div class="ml-2 ltr:block rtl:hidden text-neutral-500">&rarr;</div>
          <div class="mr-2 ltr:hidden rtl:block text-neutral-500">&larr;</div>
        </a>
      </li>`;
    });
    hasResults = true;
  } else {
    hasResults = false;
  }

  output.innerHTML = resultsHTML;
  if (items.length > 0 && output.firstChild) {
    first = output.firstChild.firstElementChild;
    last = output.lastChild.firstElementChild;
  }
}

function fallbackFuseSearch(term) {
  if (!indexed) {
    buildIndex();
  }
  if (!fuse) {
    renderResults([]);
    return;
  }
  const items = fuse.search(term).map(function (r) {
    return r.item;
  });
  renderResults(items);
}

async function executeQuery(term) {
  const trimmed = (term || "").trim();
  if (!trimmed) {
    renderResults([]);
    return;
  }

  const seq = ++latestQuerySeq;
  const indexName = getAlgoliaIndexName();
  const endpoint = `https://${ALGOLIA_APP_ID}-dsn.algolia.net/1/indexes/${encodeURIComponent(indexName)}/query`;

  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "X-Algolia-Application-Id": ALGOLIA_APP_ID,
        "X-Algolia-API-Key": ALGOLIA_SEARCH_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: trimmed,
        hitsPerPage: 10,
      }),
    });

    if (!resp.ok) {
      throw new Error("Algolia HTTP " + resp.status);
    }

    const data = await resp.json();
    if (seq !== latestQuerySeq) return;

    const hits = (data.hits || []).map(function (hit) {
      var section = hit.section || "";
      if (!section && Array.isArray(hit.categories) && hit.categories.length > 0) {
        section = hit.categories.join(", ");
      }
      var summary = hit.summary || "";
      if (!summary && hit.content) {
        summary = String(hit.content).slice(0, 160);
      }
      return {
        title: hit.title || "",
        section: section,
        date: hit.date || "",
        summary: summary,
        permalink: hit.permalink || hit.uri || "#",
        externalUrl: hit.externalUrl || "",
      };
    });

    renderResults(hits);
  } catch (_err) {
    if (seq === latestQuerySeq) {
      fallbackFuseSearch(trimmed);
    }
  }
}
