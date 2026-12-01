// =====================================================
// NEXT
// =====================================================

connection.on("clickedNext", function () {

    console.log("CLICKED NEXT");

    const message = String(
        $("#smsMessage").val() || ""
    ).trim();

    if (!message) {
        alert("Please enter an SMS message.");
        return;
    }

    /*
     * Use the Journey Entry Event configuration.
     * No separate phone-field selection is required.
     */

    if (!eventDefinitionKey) {
        alert("Journey Event Definition Key is missing.");
        return;
    }

    /*
     * Detect the mobile/phone field from the
     * Journey Entry Event fields.
     */

    if (!selectedPhoneField) {
        selectedPhoneField = detectPhoneField(
            journeyEventFields
        );
    }

    if (!selectedPhoneField) {
        alert(
            "No Mobile / Phone field was found in the Journey Entry Event. Please check the event data source."
        );
        return;
    }

    /*
     * Create the Journey Builder data binding.
     */

    const phoneBinding =
        `{{Event.${eventDefinitionKey}.${selectedPhoneField}}}`;

    /*
     * Build payload.
     */

    payload = payload || {};

    payload.arguments = payload.arguments || {};

    payload.arguments.execute =
        payload.arguments.execute || {};

    payload.arguments.execute.inArguments = [
        {
            contactKey: "{{Contact.Key}}"
        },
        {
            phoneNumber: phoneBinding
        },
        {
            message: message
        }
    ];

    payload.metaData = payload.metaData || {};

    payload.metaData.isConfigured = true;

    console.log(
        "Detected Event Definition Key:",
        eventDefinitionKey
    );

    console.log(
        "Detected Phone Field:",
        selectedPhoneField
    );

    console.log(
        "Phone Binding:",
        phoneBinding
    );

    console.log(
        "Final Payload:",
        JSON.stringify(payload, null, 2)
    );

    connection.trigger("updateActivity", payload);

});
