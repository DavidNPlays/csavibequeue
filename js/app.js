// ===================================================================
//  VIBEQUEUE — js/app.js
//  CSA Web Design | Milestone 6
// ===================================================================
//
//  WHAT THIS FILE DOES
//  -------------------
//  This file is the "brain" of the website. HTML is the structure,
//  CSS is the style, and JavaScript (this file) is the behavior —
//  everything that moves, changes, or reacts to the user lives here.
//
//  FEATURES IN THIS FILE
//  ----------------------
//  1.  State       — variables that remember the app's current status
//  2.  DOM refs    — grabbing HTML elements so JS can change them
//  3.  Auth        — login / logout flow
//  4.  Login modal — the popup form (demo: accepts any input)
//  5.  Save        — bookmark playlists and persist them in localStorage
//  6.  Profile     — full-page view of saved playlists + user stats
//  7.  Sort        — reorder cards A→Z, Z→A, or by mood
//  8.  Filter      — show only cards that match the selected mood
//  9.  Events      — wiring user actions (clicks, typing) to functions
//  10. Toast       — brief pop-up confirmations for save / unsave
//  11. Init        — code that runs once when the page first loads
//
//  KEY JAVASCRIPT CONCEPTS USED
//  -----------------------------
//  • Variables (var)    — named containers that hold data
//  • Arrays             — ordered lists, e.g. savedPlaylists = ['id1','id2']
//  • Functions          — reusable blocks of code
//  • Conditionals (if)  — "if this is true, do that"
//  • Loops (forEach)    — repeat something for every item in a list
//  • DOM manipulation   — reading and changing HTML from JavaScript
//  • Event listeners    — "when the user does X, run function Y"
//  • localStorage       — browser's built-in key-value storage that
//                         survives page refreshes (like a mini database)
//  • setTimeout         — run code after a delay (used for the toast)
//  • CSS class toggling — add/remove classes to trigger CSS styles
//
// ===================================================================


// ===================================================================
//  1. STATE  (the app's memory)
// ===================================================================
// State = variables that track "what's currently happening."
// Storing state in variables (instead of re-reading the DOM every time)
// keeps the code faster and easier to reason about.

// localStorage.getItem() returns a string or null.
// We compare to 'true' because localStorage can only store strings —
// booleans get converted to "true" / "false" automatically on setItem().
var isLoggedIn = localStorage.getItem('vq_loggedIn') === 'true';

// JSON.parse() converts the stored string back into a real JS array.
// If nothing has been saved yet, we default to an empty array [].
var savedPlaylists = JSON.parse(localStorage.getItem('vq_saved') || '[]');

// These two track the current filter / sort selection so filterCards()
// always knows what to apply without reading the DOM each time.
var currentMood = 'all';
var currentSort = 'default';

// The email the user typed in the login form — used to personalise
// the profile page (avatar initial, display name).
var userEmail = localStorage.getItem('vq_email') || '';


// ===================================================================
//  2. DOM REFERENCES  (getting handles to HTML elements)
// ===================================================================
// document.getElementById() searches the whole page for an element
// with a matching id="..." attribute and returns it as a JS object.
// document.querySelector() finds the FIRST element matching a CSS
// selector. document.querySelectorAll() finds ALL matching elements
// and returns a NodeList (similar to an array).
//
// We store these in variables so we don't have to call getElementById
// over and over — that would re-scan the DOM each time, which is slow.

// ── Header ──
var authBtn    = document.getElementById('authBtn');    // Login / Logout button
var profileBtn = document.getElementById('profileBtn'); // "Profile" nav link

// ── Page sections we show/hide when switching views ──
// When the user clicks "Profile" we hide these and show the profile page.
// When they click "Back" we reverse it.
var heroSection     = document.querySelector('.hero');     // Big headline banner
var featuredSection = document.getElementById('featuredSection'); // Spotify embed
var controlsSection = document.querySelector('.controls'); // Search + filter bar
var mainSection     = document.querySelector('main');      // Playlist card grid

// ── Profile page ──
var profilePage    = document.getElementById('profilePage');
var profileBack    = document.getElementById('profileBack');
var profileAvatar  = document.getElementById('profileAvatar');
var profileName    = document.getElementById('profileName');
var profileEmail   = document.getElementById('profileEmail');
var statSaved      = document.getElementById('statSaved');
var statMoods      = document.getElementById('statMoods');
var profileContent = document.getElementById('profileContent');

// ── Search / filter / sort controls ──
var searchInput = document.getElementById('searchInput');
var filterBtns  = document.querySelectorAll('.filter-btn'); // returns a NodeList
var sortSelect  = document.getElementById('sortSelect');

// ── Playlist grid ──
var grid         = document.getElementById('playlistGrid');
var resultsCount = document.getElementById('resultsCount');
var noResults    = document.getElementById('noResults');

// ── Login modal ──
var loginOverlay = document.getElementById('loginOverlay');
var loginClose   = document.getElementById('loginClose');
var loginSubmit  = document.getElementById('loginSubmit');
var loginEmail   = document.getElementById('loginEmail');
var loginPass    = document.getElementById('loginPass');

// ── Toast ──
var toastEl    = document.getElementById('toast');
var toastTimer = null; // holds the ID returned by setTimeout so we can cancel it

// ── Card snapshot ──
// Array.from() converts the NodeList into a real Array so we can use
// .filter() and .sort() on it later. We capture the cards ONCE at load
// so we always have the original order for the "default" sort.
var originalCards = Array.from(grid.querySelectorAll('.card'));


// ===================================================================
//  3. AUTH  (login / logout)
// ===================================================================

// updateAuthUI() is called every time the login state changes.
// It makes the UI match the current value of isLoggedIn.
// This pattern — "one function that syncs state → UI" — is a
// common and reliable way to keep UI in sync with data.
function updateAuthUI() {
  if (isLoggedIn) {
    authBtn.textContent = 'Logout';
    authBtn.classList.add('active');    // CSS fills the button dark when active
  } else {
    authBtn.textContent = 'Login';
    authBtn.classList.remove('active');
  }

  // Show save buttons only when logged in. The CSS sets display:none by
  // default; here we override that with 'flex' to make them visible.
  document.querySelectorAll('.save-btn').forEach(function(btn) {
    btn.style.display = isLoggedIn ? 'flex' : 'none';
  });

  // Keep the saved bookmark icons visually in sync too
  updateSaveBtnStates();
}

// authBtn click: if logged in → log out. If logged out → open login popup.
authBtn.addEventListener('click', function() {
  if (isLoggedIn) {
    // Log out: clear all stored user data
    isLoggedIn = false;
    userEmail  = '';
    localStorage.setItem('vq_loggedIn', false);
    localStorage.setItem('vq_email', '');
    updateAuthUI();

    // If we're on the profile page when they log out, go back home
    showHome();
  } else {
    // Not logged in yet — open the login popup
    loginOverlay.classList.remove('hidden');
    loginEmail.value = ''; // clear any previous input
    loginPass.value  = '';
    loginEmail.focus();    // auto-focus the first field for convenience
  }
});


// ===================================================================
//  4. LOGIN MODAL
// ===================================================================
// This is a DEMO login — it accepts any email and password.
// In a real app you would send a request to a server here and only
// log in if the credentials matched a database record.

function closeLogin() {
  // Adding the 'hidden' class lets CSS set display:none (cleaner than
  // setting element.style.display directly in JS).
  loginOverlay.classList.add('hidden');
}

function doLogin() {
  isLoggedIn = true;

  // Use the typed email or fall back to 'user' if the field was empty.
  // .trim() removes any leading/trailing spaces the user may have typed.
  userEmail = loginEmail.value.trim() || 'user';

  // Persist the login state so it survives page refresh
  localStorage.setItem('vq_loggedIn', true);
  localStorage.setItem('vq_email', userEmail);

  updateAuthUI();
  closeLogin();
}

// Close button (the X in the top-right corner of the modal)
loginClose.addEventListener('click', closeLogin);

// Clicking the dark backdrop behind the modal also closes it.
// e.target is the exact element that was clicked. We only close if
// they clicked the overlay itself, not something inside the panel.
loginOverlay.addEventListener('click', function(e) {
  if (e.target === loginOverlay) {
    closeLogin();
  }
});

// "Sign In" button triggers the login
loginSubmit.addEventListener('click', doLogin);

// Keyboard shortcuts: Enter in password field → submit
loginPass.addEventListener('keydown', function(e) {
  if (e.key === 'Enter') { doLogin(); }
});

// Enter in email field → move focus to password field
loginEmail.addEventListener('keydown', function(e) {
  if (e.key === 'Enter') { loginPass.focus(); }
});

// Escape key closes the modal from anywhere on the page
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') { closeLogin(); }
});


// ===================================================================
//  5. SAVE / UNSAVE PLAYLISTS
// ===================================================================

// Syncs the appearance of every save button (bookmark icon) on the
// main page to match the current savedPlaylists array.
// .classList.toggle(className, condition) adds the class if condition
// is true, removes it if false — in one concise line.
function updateSaveBtnStates() {
  document.querySelectorAll('.save-btn').forEach(function(btn) {
    var id      = btn.closest('.card').dataset.id; // read data-id="..." attribute
    var isSaved = savedPlaylists.includes(id);     // .includes() checks array membership

    btn.classList.toggle('saved', isSaved);

    // Accessible label for screen readers
    btn.setAttribute('aria-label', isSaved ? 'Unsave playlist' : 'Save playlist');
  });
}

// Attach a click listener to every save button.
// .forEach() loops through every element in the NodeList.
document.querySelectorAll('.save-btn').forEach(function(btn) {
  btn.addEventListener('click', function() {
    var id = btn.closest('.card').dataset.id;

    if (savedPlaylists.includes(id)) {
      // REMOVE: .filter() returns a NEW array without that id.
      // We reassign savedPlaylists — the original array is not mutated.
      savedPlaylists = savedPlaylists.filter(function(p) { return p !== id; });
      showToast('Removed from saved playlists');
    } else {
      // ADD: .push() appends to the end of the array
      savedPlaylists.push(id);
      showToast('Saved to your profile! ✓');
    }

    // JSON.stringify() converts the array back into a string for storage
    localStorage.setItem('vq_saved', JSON.stringify(savedPlaylists));

    updateSaveBtnStates();
  });
});


// ===================================================================
//  6. PROFILE PAGE
// ===================================================================
// Instead of a modal overlay, we implement the profile as a full
// page. We hide the home sections and show the profile section,
// then reverse that to go back. This creates a "page transition"
// feel without any routing library.

function showProfile() {
  // Hide all home-page sections
  heroSection.style.display     = 'none';
  featuredSection.style.display = 'none';
  controlsSection.style.display = 'none';
  mainSection.style.display     = 'none';

  // Show the profile section (removing 'hidden' lets its CSS display it)
  profilePage.classList.remove('hidden');

  // Build the profile content based on current state
  renderProfile();

  // Scroll back to the top so the user sees the profile header
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showHome() {
  // Restore all home sections — '' (empty string) removes the inline
  // style override and lets the element's original CSS display value win.
  heroSection.style.display     = '';
  featuredSection.style.display = '';
  controlsSection.style.display = '';
  mainSection.style.display     = '';

  profilePage.classList.add('hidden');
}

// "Profile" nav link → show profile page
profileBtn.addEventListener('click', function(e) {
  e.preventDefault(); // Stop the <a> tag from navigating to "#"
  showProfile();
});

// "Back to playlists" button → return home
profileBack.addEventListener('click', showHome);

// Build everything that appears on the profile page
function renderProfile() {

  // ── User info ──
  if (isLoggedIn && userEmail) {
    // charAt(0) gets the first character, toUpperCase() capitalizes it
    profileAvatar.textContent = userEmail.charAt(0).toUpperCase();

    // split('@')[0] takes everything before the @ sign as the display name
    var name = userEmail.split('@')[0];
    profileName.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    profileEmail.textContent = userEmail;
  } else {
    profileAvatar.textContent = '?';
    profileName.textContent   = 'Guest';
    profileEmail.textContent  = 'Not signed in';
  }

  // ── Stats ──
  statSaved.textContent = savedPlaylists.length;

  // Count unique moods across saved playlists using an array as a set.
  // We check indexOf() before pushing so we never add a duplicate mood.
  var moods = [];
  savedPlaylists.forEach(function(id) {
    var card = document.querySelector('.card[data-id="' + id + '"]');
    if (card && moods.indexOf(card.dataset.mood) === -1) {
      moods.push(card.dataset.mood);
    }
  });
  statMoods.textContent = moods.length;

  // ── Saved playlists grid ──
  profileContent.innerHTML = ''; // clear previous render

  if (!isLoggedIn) {
    profileContent.innerHTML = '<p class="profile-empty">Log in to start saving playlists.</p>';
    return; // stop here — nothing else to render
  }

  if (savedPlaylists.length === 0) {
    profileContent.innerHTML = '<p class="profile-empty">No saved playlists yet — browse and save some!</p>';
    return;
  }

  var profileGrid = document.createElement('div');
  profileGrid.className = 'profile-grid';

  savedPlaylists.forEach(function(id) {
    // Find the original card in the hidden home page
    var source = document.querySelector('.card[data-id="' + id + '"]');
    if (!source) return;

    // cloneNode(true) makes a deep copy — all child elements are included.
    // We use a clone so the original card stays intact on the home page.
    var clone = source.cloneNode(true);

    // Remove the save/unsave button — replace it with a "Remove" button
    var saveBtn = clone.querySelector('.save-btn');
    if (saveBtn) saveBtn.remove();

    var actions   = clone.querySelector('.card-actions');
    var unsaveBtn = document.createElement('button');
    unsaveBtn.className   = 'unsave-btn';
    unsaveBtn.textContent = 'Remove';
    unsaveBtn.dataset.id  = id;

    // When "Remove" is clicked, update the array, persist it, and re-render.
    // This closure captures 'id' from the outer forEach loop —
    // each button remembers which playlist ID belongs to it.
    unsaveBtn.addEventListener('click', function() {
      savedPlaylists = savedPlaylists.filter(function(p) { return p !== id; });
      localStorage.setItem('vq_saved', JSON.stringify(savedPlaylists));
      updateSaveBtnStates();
      showToast('Removed from saved playlists');
      renderProfile(); // re-render to reflect the removal
    });

    actions.appendChild(unsaveBtn);
    profileGrid.appendChild(clone);
  });

  profileContent.appendChild(profileGrid);
}


// ===================================================================
//  7. SORT
// ===================================================================
// sortCards() takes an array of card elements and returns a NEW sorted
// array without modifying the original. This is important because we
// want to keep originalCards in its original order for "default" sort.

function sortCards(cards) {
  // .slice() with no arguments copies the array.
  // We sort the copy so originalCards is never mutated.
  var sorted = cards.slice();

  if (currentSort === 'az') {
    // .sort() with a comparator function. localeCompare() handles
    // special characters and case-insensitive comparison correctly.
    sorted.sort(function(a, b) {
      var titleA = a.querySelector('.card-title').textContent.trim();
      var titleB = b.querySelector('.card-title').textContent.trim();
      return titleA.localeCompare(titleB);
    });

  } else if (currentSort === 'za') {
    // Same as above but arguments swapped → descending order
    sorted.sort(function(a, b) {
      var titleA = a.querySelector('.card-title').textContent.trim();
      var titleB = b.querySelector('.card-title').textContent.trim();
      return titleB.localeCompare(titleA);
    });

  } else if (currentSort === 'mood') {
    // Sort by mood in a fixed order using an object as a lookup table.
    // moodOrder[mood] gives us a number; lower numbers come first.
    var moodOrder = { chill: 0, focus: 1, hype: 2, sad: 3, throwback: 4 };
    sorted.sort(function(a, b) {
      return (moodOrder[a.dataset.mood] || 99) - (moodOrder[b.dataset.mood] || 99);
    });
  }

  // If currentSort === 'default', none of the if-branches run and
  // we return the array in its original order.
  return sorted;
}


// ===================================================================
//  8. FILTER + DISPLAY
// ===================================================================
// filterCards() is the central display function. Any time the user
// types, clicks a filter, or changes the sort — this runs.
// It always works from originalCards so repeated calls don't compound.

function filterCards() {
  var query = searchInput.value.toLowerCase().trim();

  // STEP 1 — Filter: keep only cards that pass BOTH checks.
  // .filter() returns a new array containing only elements where the
  // callback returns true.
  var passing = originalCards.filter(function(card) {
    var title = card.querySelector('.card-title').textContent.toLowerCase();
    var desc  = card.querySelector('.card-desc').textContent.toLowerCase();
    var mood  = card.dataset.mood;

    var moodMatch   = (currentMood === 'all') || (mood === currentMood);
    // If query is empty, !query is true → every card passes the search check
    var searchMatch = !query || title.includes(query) || desc.includes(query);

    return moodMatch && searchMatch;
  });

  // STEP 2 — Sort the filtered results
  var sorted = sortCards(passing);

  // STEP 3 — Hide ALL cards first (clean slate)
  originalCards.forEach(function(card) {
    card.style.display = 'none';
    card.classList.remove('fade-in');
    card.style.animationDelay = '';
  });

  // STEP 4 — Re-append sorted cards to the grid in the new order, then
  // reveal them with a staggered fade-in animation.
  // appendChild() moves the element if it's already in the DOM, which
  // lets us reorder cards without creating duplicate elements.
  sorted.forEach(function(card, index) {
    grid.appendChild(card);                          // move to correct position
    card.style.display      = 'flex';
    card.style.animationDelay = (index * 70) + 'ms'; // stagger delay by index
    card.classList.add('fade-in');                   // triggers the CSS animation
  });

  // STEP 5 — Update the result counter and empty-state message
  var count = sorted.length;
  resultsCount.textContent = count + ' playlist' + (count !== 1 ? 's' : '');
  noResults.style.display  = (count === 0) ? '' : 'none';
}


// ===================================================================
//  9. EVENT LISTENERS  (wiring user actions to functions)
// ===================================================================
// An event listener says: "when [element] fires [event], call [function]."
// This is the core pattern of interactive web pages.

// Search bar: run filterCards() on every keystroke ('input' fires for
// typing, paste, cut — more reliable than 'keyup' alone)
searchInput.addEventListener('input', filterCards);

// Mood filter buttons: update currentMood, mark button as active, re-filter
filterBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    // Remove 'active' from every button, then add it only to the clicked one
    filterBtns.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
    currentMood = btn.dataset.mood; // read the data-mood="chill" attribute
    filterCards();
  });
});

// Sort dropdown: update currentSort and re-display
sortSelect.addEventListener('change', function() {
  currentSort = sortSelect.value;
  filterCards();
});


// ===================================================================
//  10. TOAST NOTIFICATIONS
// ===================================================================
// A "toast" is a brief pop-up that confirms an action happened.
// It's named after toast popping up from a toaster.
//
// How the animation works:
//   • Default CSS: opacity:0, transform:translateY(8px) — invisible, shifted down
//   • Adding '.show': opacity:1, transform:translateY(0) — visible, at normal position
//   • CSS transition handles the smooth animation automatically
//
// setTimeout() runs a function after a delay (in milliseconds).
// clearTimeout() cancels a pending timer — important here so that
// clicking save twice quickly doesn't stack up multiple hide timers.

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');    // trigger CSS transition → fade in

  // Cancel any existing timer so rapid saves don't overlap
  if (toastTimer) clearTimeout(toastTimer);

  // After 2.2 seconds, fade the toast back out
  toastTimer = setTimeout(function() {
    toastEl.classList.remove('show');
  }, 2200);
}


// ===================================================================
//  11. INIT  (runs once when the page first loads)
// ===================================================================
// These two calls set up the initial state of the page.
// updateAuthUI() shows/hides save buttons based on stored login state.
// filterCards() renders all 10 cards with the opening animation.

updateAuthUI();
filterCards();
