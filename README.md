# UPI APP VELOCITY

Create a complete UPI application UI/UX using the uploaded reference images and video. Follow the exact flow, spacing, layout style, navigation structure, transaction screens, success screens, PIN screens, beneficiary management flow, and account transfer experience shown in the references.



IMPORTANT:

- Do not show Recent Transactions on Home Screen.

- Home Screen should contain:

  • Profile photo

  • Search icon

  • Notification icon

  • Scan QR

  • Pay Anyone

  • To Bank & Self A/c

  • Balance & History

  • Recharge & Bills

  • Travel & Tickets

  • Bottom floating Scan QR button

- Professional banking UI.

- White background.

- Realistic UPI style.

- Mobile-first design.



==================================================

ACCOUNT NUMBER TRANSFER FLOW

==================================================



When user selects:



To Bank & Self A/c

→ Transfer to Bank Account



Step 1:

Show bank selection screen.



User selects bank from bank list.



Examples:

- HDFC Bank

- ICICI Bank

- SBI

- Axis Bank

- Kotak

- Federal Bank

- Bank of Baroda

- IDFC First

- Yes Bank

- AU Bank



Step 2:

User enters:



- Account Number

- Confirm Account Number



NO IFSC FIELD REQUIRED.



==================================================

BENEFICIARY AUTO NAME RESOLUTION

==================================================



Create Beneficiary Management module.



Path:



Self Transfer

→ Manage Beneficiary



Beneficiary fields:



- Beneficiary Name

- Bank Name

- Account Number

- Nickname

- Mobile Number (optional)



Store beneficiary in database.



When user later performs:



- Bank Transfer

- IMPS Transfer

- NEFT Transfer

- Account Number Payment

- Self Transfer



and entered account number matches any beneficiary account number already saved in database,



THEN:



Automatically fetch and display beneficiary name.



Example:



Saved Beneficiary:



Name:

Rahul Sharma



Account:

123456789012



Later user enters:



123456789012



System automatically shows:



✓ Rahul Sharma



without asking again.



==================================================

NAME VERIFICATION LOGIC

==================================================



Priority Order:



1. Check Beneficiary Database

2. If account exists in beneficiary table:

      show saved name instantly

3. If not found:

      show:

      "Beneficiary not found"

      and allow user to continue after adding beneficiary.



==================================================

SELF TRANSFER

==================================================



Create Self Transfer module.



Features:



- My Accounts List

- Add Beneficiary

- Manage Beneficiary

- Recent Beneficiaries

- Saved Beneficiaries



Transfer Flow:



Select Beneficiary

→ Enter Amount

→ Review

→ UPI PIN

→ Success Screen



==================================================

SUCCESS SCREEN

==================================================



Use design similar to reference.



Show:



✓ Payment Successful



Amount



Recipient Name



Bank Name



Account Number (masked)



Transaction ID



UTR Number



Date & Time



Share Receipt Button



Done Button



==================================================

TRANSACTION HISTORY

==================================================



History screen should match reference style.



Filters:



- Sent

- Received

- Failed

- Processing



Search Beneficiary



Transaction Details Screen



Copy UTR



Copy Transaction ID



Share Receipt



==================================================

UPI PIN SCREEN

==================================================



Create dedicated UPI PIN screen similar to reference.



Show:



Bank Name



Masked Account



Recipient Name



Amount



4-digit or 6-digit PIN input



Numeric keypad



Secure authentication UI



==================================================

DATABASE TABLES

==================================================



beneficiaries



id

name

bank_name

account_number

nickname

mobile

created_at



transactions



id

amount

type

beneficiary_name

account_number

bank_name

utr

txn_id

status

created_at



==================================================

FINAL REQUIREMENT

==================================================



Whenever an account number entered during Bank Transfer, IMPS, NEFT, Account Transfer, or Self Transfer matches a saved beneficiary account number, automatically populate and display the beneficiary name from Manage Beneficiary records.



The application should behave like a real banking/UPI application with beneficiary-based name resolution and realistic transfer flow.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://velocitypay1947.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/58229a4c-19d6-4c86-bea8-fdb4a65a3434).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
