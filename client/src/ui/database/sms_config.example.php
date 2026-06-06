<?php
/**
 * Copy to sms_config.local.php and fill in your SMS provider credentials.
 * Semaphore is recommended for Philippine numbers (https://semaphore.co).
 */
return [
  "enabled" => true,

  /** semaphore | twilio | vonage */
  "provider" => "semaphore",

  /**
   * When true on localhost, if SMS is not configured or sending fails,
   * OTP is also written to storage/dev_phone_otp.log for testing.
   */
  "dev_bypass_sms_on_localhost" => true,

  // --- Semaphore (Philippines) — sender name max 11 chars, must be approved in Semaphore dashboard ---
  "semaphore_api_key" => "your-semaphore-api-key",
  "semaphore_sender" => "DavaoLand",

  // --- Twilio — twilio_from must be your Twilio phone number (e.g. +15551234567) ---
  "twilio_account_sid" => "",
  "twilio_auth_token" => "",
  "twilio_from" => "",

  // --- Vonage / Nexmo ---
  "vonage_api_key" => "",
  "vonage_api_secret" => "",
  "vonage_from" => "DavaoLand",

  "message_template" => "Your DavaoLand Connect verification code is {otp}. Valid for {minutes} minutes. Do not share this code.",
];
