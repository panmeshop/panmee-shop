Only change: when the PAN Finder provider returns a failure response containing the message "Please contact our Sanjana Digital Service Tech Team", replace that exact text with "Please contact our Panme Shop Tech Team" before it is returned to the frontend and before it is stored in the refund reason.

Implementation:
- Edit src/lib/pan.functions.ts
- In the provider non-success branch (after the provider API call, before building the refund reason and the returned message), check the provider response message for the exact text "Sanjana Digital Service Tech Team" and replace it with "Panme Shop Tech Team"
- No other files, UI, logic, or constants will be changed

Verification:
- Run tsgo typecheck to confirm no TypeScript errors
- Search the codebase to ensure no other "Sanjana" user-facing strings remain
