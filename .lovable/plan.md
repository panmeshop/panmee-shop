## Plan

1. **Confirm the required webhook URL**
   - Use this exact URL in PanManagerAI / UPI Gateway API Client settings:
     ```text
     https://panme.shop/api/public/webhooks/panmanager
     ```

2. **Fix the PanManagerAI dashboard configuration**
   - Open the PanManagerAI dashboard.
   - Go to **API Clients**.
   - Select the **same API Client** whose key/secret are saved in the app as `PANMANAGER_API_KEY` and `PANMANAGER_API_SECRET`.
   - Fill the **Webhook URL** field with the URL above.
   - Save changes.
   - Also confirm the redirect/return URL is:
     ```text
     https://panme.shop/dashboard/wallet
     ```

3. **Verify merchant setup**
   - Confirm the UPI merchant account is connected and active/green for that same API Client.
   - If no UPI merchant is connected, create-order can still fail even when credentials are correct.

4. **Retest Add Money**
   - Try the Add Money flow again after saving the dashboard settings.
   - If it still fails, the improved app error should now show the exact gateway message and missing field.

5. **Optional app-side improvement if still needed**
   - Add a clearer user-facing message when the gateway returns `missingFields: ["webhookUrl"]`, such as:
     ```text
     Payment gateway setup incomplete: webhook URL is missing in the PanManagerAI API Client dashboard.
     ```
   - This will not fix the gateway configuration by itself, but it will make the cause obvious in the app.

## Technical note

The gateway is rejecting order creation before payment starts because its API Client record is missing `webhookUrl`. Since this value lives inside PanManagerAI’s dashboard, the app cannot set it at runtime unless the gateway provides an API endpoint for updating API Client configuration. The code can only surface the error clearly; the actual fix is saving the webhook URL on the correct API Client.