/* script.js
   Client-side logic for the vending machine.
   - Keeps a local balance (balance variable)
   - Sends POST requests to api.php via Fetch with JSON body
   - Expects JSON responses: { success: bool, message: string, change: number, details: {...} }
*/

// ---- State (client-side) ----
// i prefer to keep a balance locally to simulate inserted coins/cash.
// But the authoritative check (is money enough?) is done by the PHP API.
let balance = 0.00;

// Utility: format number to peso string with 2 decimals
function formatPeso(n) {
  return Number(n).toFixed(2);
}

// Update the UI balance display
function updateBalanceUI() {
  const el = document.getElementById('balanceDisplay');
  el.textContent = `Current Balance: ₱${formatPeso(balance)}`;
  el.className = 'message ok';
}

// Show messages to the user (success or error)
function showMessage(text, isError = false) {
  const el = document.getElementById('responseMessage');
  el.textContent = text;
  el.className = isError ? 'message err' : 'message ok';
}

// ---- Money insertion and reset handlers ----
document.getElementById('insertBtn').addEventListener('click', () => {
  const input = document.getElementById('moneyInput');
  const raw = input.value;

  // Basic validation: must be numeric and positive
  const amount = parseFloat(raw);
  if (isNaN(amount) || amount <= 0) {
    showMessage('Please insert a valid positive amount (₱).', true);
    return;
  }

  // Add to balance (client-side). We treat balance in pesos (float).
  // We do rounding to 2 decimals to avoid showing too many digits.
  balance = Math.round((balance + amount) * 100) / 100;

  updateBalanceUI();
  showMessage(`₱${formatPeso(amount)} inserted.`, false);

  // clear input for convenience
  input.value = '';
});

// Reset machine: clear balance + messages
document.getElementById('resetBtn').addEventListener('click', () => {
  balance = 0.00;
  updateBalanceUI();
  showMessage('Machine reset. Insert money to start again.', false);
});

// ---- Buy buttons: attach event listeners to each buy button ----
document.querySelectorAll('.snack').forEach(snackEl => {
  const buyBtn = snackEl.querySelector('.buyBtn');

  buyBtn.addEventListener('click', async () => {
    // Snack identifier (key used by the API)
    const snackKey = snackEl.dataset.snack;

    // Read quantity value from sibling input
    const qtyInput = snackEl.querySelector('input.qty');
    const qty = parseInt(qtyInput.value, 10);

    // Client-side sanity checks before sending to server
    if (isNaN(qty) || qty < 1) {
      showMessage('Please enter a valid quantity (1 or more).', true);
      return;
    }

    // Build payload: snack name (key), cash=current balance (pesos), qty
    // We're sending 'cash' as the total amount the user currently has inserted.
    const payload = {
      snack: snackKey,
      cash: formatPeso(balance), // send string/number (server accepts numeric strings)
      qty: qty
    };

    showMessage('Contacting server...', false);

    try {
      // Send the POST request. Content-Type JSON.
      const res = await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      // If server returns a non-2xx status, still try to parse JSON for a message.
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        // If parsing fails, show raw text as an error
        showMessage('Server response parse error: ' + text, true);
        return;
      }

      // Now data is parsed JSON from API
      if (res.ok && data.success) {
        // Server indicates transaction successful and returns 'change'
        // I'll treat 'change' as the remaining balance (in pesos)
        // Convert to number and normalize to 2 decimals
        const newBalance = Math.round((Number(data.change) * 100)) / 100;
        balance = newBalance;
        updateBalanceUI();

        // Show friendly success message using server-supplied details for clarity
        const details = data.details || {};
        showMessage(`✓ ${data.message} (Bought ${details.qty} x ${details.snack || snackKey}. Remaining: ₱${formatPeso(balance)}).`, false);
      } else {
        // API returned success: false or HTTP error code
        const msg = data.message || 'Transaction failed (unknown reason).';
        showMessage('✖ ' + msg, true);
      }
    } catch (err) {
      // Network or fetch error
      showMessage('Network error: ' + err.message, true);
    }
  });
});

// Initialize UI on page load
updateBalanceUI();
showMessage('Insert money and select a snack.', false);
