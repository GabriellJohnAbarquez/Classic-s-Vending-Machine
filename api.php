<?php
// --------------------------------------------
// API: Handles snack vending transactions
// --------------------------------------------

// Always return JSON
header("Content-Type: application/json");

// Get POST data
$snack = $_POST['snack'] ?? '';
$price = $_POST['price'] ?? 0;
$cash = $_POST['cash'] ?? '';
$quantity = $_POST['quantity'] ?? '';

// Validate input
if (empty($cash) || empty($quantity)) {
  echo json_encode([
    "success" => false,
    "message" => "Please fill in both cash and quantity fields."
  ]);
  exit;
}

if (!is_numeric($cash) || !is_numeric($quantity) || $cash <= 0 || $quantity <= 0) {
  echo json_encode([
    "success" => false,
    "message" => "Invalid input. Please enter positive numbers."
  ]);
  exit;
}

// Calculate total cost
$total = $price * $quantity;

// Check if cash is enough
if ($cash < $total) {
  echo json_encode([
    "success" => false,
    "message" => "Insufficient cash. You need ₱$total to buy $quantity piece(s) of $snack."
  ]);
  exit;
}

// Calculate change
$change = $cash - $total;

// Success response
echo json_encode([
  "success" => true,
  "message" => "You bought $quantity piece(s) of $snack!",
  "change" => number_format($change, 2)
]);
?>
