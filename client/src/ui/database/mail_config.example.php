<?php

/**
 * Copy this file to mail_config.local.php and fill in real values.
 * mail_config.local.php is not committed to git.
 *
 * Gmail (recommended):
 * 1. Turn on 2-Step Verification for your Google account.
 * 2. Create an App Password: https://myaccount.google.com/apppasswords
 * 3. Use the 16-character app password as smtp_pass (NOT your normal Gmail password).
 *
 * Yahoo:
 *   smtp_host => smtp.mail.yahoo.com, port 587, smtp_secure => tls
 *   Use a Yahoo app password if 2FA is enabled.
 */
return [
    "smtp_host" => "smtp.gmail.com",
    "smtp_port" => 587,
    "smtp_secure" => "tls",
    "smtp_user" => "your-email@gmail.com",
    "smtp_pass" => "your-16-char-app-password",
    "from_email" => "your-email@gmail.com",
    "from_name" => "Restate",

    /**
     * Local XAMPP only: if true and the site runs on localhost, OTP is written to
     * storage/dev_verification_otp.log and email send is skipped (registration still works).
     * Set to false when SMTP is configured for production.
     */
    "dev_bypass_smtp_on_localhost" => true,
];
