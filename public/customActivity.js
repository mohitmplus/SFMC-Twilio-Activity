// =========================================================
// SFMC JOURNEY BUILDER CUSTOM ACTIVITY
// Twilio SMS
// =========================================================

(function () {

    "use strict";


    // =====================================================
    // POSTMONGER
    // =====================================================

    const connection =
        new Postmonger.Session();


    // =====================================================
    // GLOBAL STATE
    // =====================================================

    let payload = {};

    let eventDefinitionKey = "";

    let journeyEventFields = [];

    let selectedPhoneField = "";


    // =====================================================
    // API CONFIGURATION
    // =====================================================

    const API_BASE_URL =
        window.location.origin;


    // =====================================================
    // LOGGING
    // =====================================================

    function log(message, data) {

        console.log(
            "[TWILIO ACTIVITY]",
            message,
            data || ""
        );

    }


    // =====================================================
    // PHONE FIELD DETECTION
    // =====================================================

    function detectPhoneField(fields) {

        if (!Array.isArray(fields)) {
            return "";
        }

        const phonePatterns = [
            "mobilephone",
            "mobile_phone",
            "mobile",
            "phone",
            "phonenumber",
            "phone_number",
            "telephone",
            "cellphone",
            "cell_phone"
        ];

        const matchedField = fields.find(field => {

            const name = String(
                field.name || field.key || field.value || ""
            ).toLowerCase().replace(/[^a-z0-9]/g, "");

            return phonePatterns.some(pattern =>
                name.includes(
                    pattern.replace(/[^a-z0-9]/g, "")
                )
            );

        });

        return matchedField
            ? matchedField.name || matchedField.key || matchedField.value
            : "";

    }


    // =====================================================
    // LOAD JOURNEY EVENT FIELDS
    // =====================================================

    function loadEventFields() {

        if (!eventDefinitionKey) {

            log(
                "Event Definition Key is not available."
            );

            return;

        }

        log(
            "Loading Journey Event Fields",
            eventDefinitionKey
        );

        $.ajax({

            url:
                `${API_BASE_URL}/event-fields?eventDefinitionKey=${encodeURIComponent(eventDefinitionKey)}`,

            method: "GET",

            dataType: "json",

            success: function (response) {

                log(
                    "Event Fields Response",
                    response
                );

                journeyEventFields =
                    response.fields || response || [];

                if (!Array.isArray(journeyEventFields)) {
                    journeyEventFields = [];
                }

                /*
                 * Automatically detect a phone field
                 * if no existing configuration is available.
                 */

                if (!selectedPhoneField) {

                    selectedPhoneField =
                        detectPhoneField(
                            journeyEventFields
                        );

                }

                renderPhoneFieldSelector();

            },

            error: function (xhr, status, error) {

                console.error(
                    "Unable to load Journey Event Fields:",
                    error
                );

                console.error(
                    xhr.responseText
                );

            }

        });

    }


    // =====================================================
    // RENDER PHONE FIELD SELECTOR
    // =====================================================

    function renderPhoneFieldSelector() {

        /*
         * The phone selector is retained in this
         * original file for displaying available fields.
         */

        const container =
            document.querySelector(".variables-box");

        if (!container) {
            return;
        }

        let selector =
            document.getElementById("phoneField");

        if (!selector) {

            const wrapper =
                document.createElement("div");

            wrapper.className =
                "phone-field-wrapper";

            wrapper.innerHTML = `
                <label for="phoneField">
                    Mobile / Phone Field
                </label>
                <select id="phoneField">
                    <option value="">
                        Select Mobile / Phone Field
                    </option>
                </select>
            `;

            container.appendChild(wrapper);

            selector =
                document.getElementById("phoneField");

        }

        selector.innerHTML = `
            <option value="">
                Select Mobile / Phone Field
            </option>
        `;

        journeyEventFields.forEach(field => {

            const fieldName =
                field.name || field.key || field.value;

            if (!fieldName) {
                return;
            }

            const option =
                document.createElement("option");

            option.value = fieldName;

            option.textContent =
                field.label || fieldName;

            selector.appendChild(option);

        });

        if (selectedPhoneField) {

            selector.value =
                selectedPhoneField;

        }

        selector.addEventListener(
            "change",
            function () {

                selectedPhoneField =
                    selector.value || "";

                log(
                    "Selected Phone Field",
                    selectedPhoneField
                );

            }
        );

    }


    // =====================================================
    // JOURNEY INTERACTION
    // =====================================================

    connection.on(
        "initActivity",
        function (data) {

            log(
                "INIT ACTIVITY",
                data
            );

            payload = data || {};

            restoreActivityConfiguration();

        }
    );


    // =====================================================
    // REQUESTED INTERACTION
    // =====================================================

    connection.on(
        "requestedInteraction",
        function (interaction) {

            log(
                "REQUESTED INTERACTION",
                interaction
            );

            if (
                interaction &&
                interaction.triggers &&
                interaction.triggers.length
            ) {

                const trigger =
                    interaction.triggers[0];

                eventDefinitionKey =
                    trigger.eventDefinitionKey || "";

            }

            if (eventDefinitionKey) {
                loadEventFields();
            }

        }
    );


    // =====================================================
    // REQUESTED ACTIVITY
    // =====================================================

    connection.on(
        "requestedActivity",
        function (data) {

            log(
                "REQUESTED ACTIVITY",
                data
            );

            payload = data || {};

            restoreActivityConfiguration();

        }
    );


    // =====================================================
    // RESTORE ACTIVITY CONFIGURATION
    // =====================================================

    function restoreActivityConfiguration() {

        try {

            const args =
                payload?.arguments?.execute?.inArguments || [];

            /*
             * Restore SMS message.
             */

            const messageArg =
                args.find(
                    item =>
                        item &&
                        Object.prototype
                            .hasOwnProperty
                            .call(
                                item,
                                "message"
                            )
                );

            if (messageArg) {

                $("#smsMessage")
                    .val(
                        messageArg.message || ""
                    )
                    .trigger("input");

            }


            /*
             * Restore phone binding.
             */

            const phoneArg =
                args.find(
                    item =>
                        item &&
                        Object.prototype
                            .hasOwnProperty
                            .call(
                                item,
                                "phoneNumber"
                            )
                );

            if (phoneArg) {

                const phoneValue =
                    String(
                        phoneArg.phoneNumber || ""
                    );

                const match =
                    phoneValue.match(
                        /^\{\{Event\.(.+?)\.(.+?)\}\}$/
                    );

                if (match) {

                    eventDefinitionKey =
                        eventDefinitionKey ||
                        match[1];

                    selectedPhoneField =
                        match[2];

                    console.log(
                        "Restored Phone Field:",
                        selectedPhoneField
                    );

                }

            }


            /*
             * If fields have already loaded,
             * refresh phone selector.
             */

            if (journeyEventFields.length) {

                renderPhoneFieldSelector();

            }

        }
        catch (error) {

            console.error(
                "Unable to restore activity configuration:",
                error
            );

        }

    }


    // =====================================================
    // NEXT
    // =====================================================

    connection.on(
        "clickedNext",
        function () {

            console.log(
                "================================================"
            );

            console.log(
                "CLICKED NEXT"
            );

            console.log(
                "================================================"
            );


            const message =
                String(
                    $("#smsMessage").val() || ""
                ).trim();


            if (!message) {

                alert(
                    "Please enter an SMS message."
                );

                return;

            }


            /*
             * Read the phone-number binding from
             * the existing Journey Builder activity
             * configuration.
             */

            const existingArguments =
                payload?.arguments?.execute?.inArguments || [];

            const phoneArgument =
                existingArguments.find(
                    item =>
                        item &&
                        Object.prototype.hasOwnProperty.call(
                            item,
                            "phoneNumber"
                        )
                );

            const phoneBinding =
                String(
                    phoneArgument?.phoneNumber || ""
                ).trim();


            if (!phoneBinding) {

                alert(
                    "The Mobile / Phone field is not available in the Journey Builder activity configuration. Please configure it there and reopen this activity."
                );

                return;

            }


            /*
             * Validate the Journey Builder phone binding.
             */

            const phoneMatch =
                phoneBinding.match(
                    /^\{\{Event\.(.+?)\.(.+?)\}\}$/
                );


            if (!phoneMatch) {

                alert(
                    "The Mobile / Phone field binding is invalid. Please check the Journey Builder configuration."
                );

                return;

            }


            eventDefinitionKey =
                phoneMatch[1];

            selectedPhoneField =
                phoneMatch[2];


            /*
             * Build the activity payload.
             */

            payload =
                payload || {};

            payload.arguments =
                payload.arguments || {};

            payload.arguments.execute =
                payload.arguments.execute || {};


            payload.arguments.execute.inArguments = [

                {
                    contactKey:
                        "{{Contact.Key}}"
                },

                {
                    phoneNumber:
                        phoneBinding
                },

                {
                    message:
                        message
                }

            ];


            payload.metaData =
                payload.metaData || {};

            payload.metaData.isConfigured =
                true;


            /*
             * Helpful metadata.
             */

            payload.metaData
                .selectedPhoneField =
                    selectedPhoneField;

            payload.metaData
                .eventDefinitionKey =
                    eventDefinitionKey;


            console.log(
                "================================================"
            );

            console.log(
                "FINAL ACTIVITY PAYLOAD"
            );

            console.log(
                JSON.stringify(
                    payload,
                    null,
                    2
                )
            );

            console.log(
                "================================================"
            );


            /*
             * Send configuration to Journey Builder.
             */

            connection.trigger(
                "updateActivity",
                payload
            );

        }
    );


    // =====================================================
    // PREVIOUS
    // =====================================================

    connection.on(
        "clickedBack",
        function () {

            console.log(
                "Clicked Back"
            );

            connection.trigger(
                "prevStep"
            );

        }
    );


    // =====================================================
    // CANCEL
    // =====================================================

    connection.on(
        "clickedCancel",
        function () {

            console.log(
                "Clicked Cancel"
            );

            connection.trigger(
                "cancel"
            );

        }
    );


    // =====================================================
    // READY
    // =====================================================

    $(document).ready(function () {

        console.log(
            "================================================"
        );

        console.log(
            "TWILIO SMS CUSTOM ACTIVITY INITIALIZING"
        );

        console.log(
            "================================================"
        );

        connection.trigger("ready");

        console.log(
            "Postmonger READY triggered"
        );

        connection.trigger("requestInteraction");

        console.log(
            "Requested Journey Interaction"
        );

        connection.trigger("requestActivity");

        console.log(
            "Requested Activity Configuration"
        );

    });


})();
