
// =========================================================
// GET JOURNEY EVENT FIELDS
// =========================================================

app.get("/event-fields", async (req, res) => {
    try {
        const eventDefinitionKey =
            String(req.query.eventDefinitionKey || "").trim();

        if (!eventDefinitionKey) {
            return res.status(400).json({
                success: false,
                message: "Event Definition Key is required."
            });
        }

        // 1. Get SFMC OAuth token
        const tokenResponse = await fetch(
            `${process.env.SFMC_AUTH_BASE}/v2/token`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    grant_type: "client_credentials",
                    client_id: process.env.SFMC_CLIENT_ID,
                    client_secret: process.env.SFMC_CLIENT_SECRET,
                    ...(process.env.SFMC_ACCOUNT_ID
                        ? { account_id: process.env.SFMC_ACCOUNT_ID }
                        : {})
                })
            }
        );

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok) {
            throw new Error(
                `SFMC Authentication failed: ${
                    JSON.stringify(tokenData)
                }`
            );
        }

        const accessToken = tokenData.access_token;
        const restBase = tokenData.rest_instance_url;

        if (!accessToken || !restBase) {
            throw new Error(
                "SFMC authentication did not return access token or REST URL."
            );
        }

        // 2. Retrieve Event Definition
        const eventUrl =
            `${restBase}interaction/v1/eventDefinitions/key:` +
            encodeURIComponent(eventDefinitionKey);

        const eventResponse = await fetch(eventUrl, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/json"
            }
        });

        const eventData = await eventResponse.json();

        if (!eventResponse.ok) {
            throw new Error(
                `Event Definition API failed (${eventResponse.status}): ${
                    JSON.stringify(eventData)
                }`
            );
        }

        // 3. Extract Data Extension ID
        const dataExtensionId =
            eventData.dataExtensionId ||
            eventData.dataExtensionID;

        if (!dataExtensionId) {
            throw new Error(
                "Data Extension ID not found in Event Definition response."
            );
        }

        // 4. Retrieve Data Extension fields
        const fieldsUrl =
            `${restBase}data/v1/customobjects/` +
            `${encodeURIComponent(dataExtensionId)}/fields`;

        const fieldsResponse = await fetch(fieldsUrl, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/json"
            }
        });

        const fieldsData = await fieldsResponse.json();

        if (!fieldsResponse.ok) {
            throw new Error(
                `Data Extension Fields API failed (${fieldsResponse.status}): ${
                    JSON.stringify(fieldsData)
                }`
            );
        }

        // 5. Normalize fields for customActivity.js
        const fields = (
            Array.isArray(fieldsData.items)
                ? fieldsData.items
                : Array.isArray(fieldsData.fields)
                    ? fieldsData.fields
                    : []
        ).map(field => ({
            name: field.name || field.Name,
            type: field.type || field.fieldType || field.FieldType
        })).filter(field => field.name);

        console.log("Event Definition:", eventDefinitionKey);
        console.log("Data Extension ID:", dataExtensionId);
        console.log("Fields retrieved:", fields.length);

        return res.json({
            success: true,
            eventDefinitionKey,
            dataExtensionId,
            fields
        });

    } catch (error) {
        console.error("Event Fields Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to retrieve Journey Event fields."
        });
    }
});
