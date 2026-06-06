<?php
/**
 * Active SMS configuration (not committed to git).
 * Semaphore sender names must be ≤ 11 characters and approved in your Semaphore account.
 */
return [
  "enabled" => true,
  "provider" => "semaphore",

  /** Set false to force real SMS and show errors instead of dev log fallback. */
  "dev_bypass_sms_on_localhost" => false,

  "semaphore_api_key" => "a19ffec40edf5dca723c9a1bdab256f4",
  "semaphore_sender" => "DavaoLand",

  "twilio_account_sid" => "AC37fb75a5e70b41f7e5d4fd53530dd793",
  "twilio_auth_token" => "63c09a660bf4f4ed00f376f698d2c504",
  "twilio_from" => "",

  "vonage_api_key" => "",
  "vonage_api_secret" => "",
  "vonage_from" => "DavaoLand",

  "message_template" => "Your DavaoLand Connect verification code is {otp}. Valid for {minutes} minutes. Do not share this code.",
];
