import { TiltifySettings } from "@/tiltify-integration";
import { IntegrationData } from "@crowbartools/firebot-types";

const testCampaignId: string = "e3c0b90e-2a6a-492f-81ec-e1521692668b";

export const testIntegrationData: IntegrationData<TiltifySettings> = {
    'settings': {},
    'userSettings': {
        'integrationSettings': {
            'pollInterval': 5,
            'donationMatchesPollingMultiplier': 3,
            'milestonesPollingMultiplier': 10,
            'verboseMode': true,
        },
        'campaignSettings': {
            'campaignId': testCampaignId
        }
    }
};

export const testDatabaseEmpty = {'tiltify': {}};

export const testDatabaseData = {
    'tiltify': 
    {
        testCampaignId: {
            "milestones": [
                {
                    "active": true,
                    "id": "fc0dc00c-63aa-419e-81fa-88bd89a1c169",
                    "name": "Paint the 1st Potato!",
                    "amount": {
                        "value": "100",
                        "currency": "USD"
                    },
                    "inserted_at": "2026-11-17T20:07:38Z",
                    "updated_at": "2026-11-17T20:12:28Z",
                    "legacy_id": 497091,
                    "reached": true
                },
                {
                    "active": true,
                    "id": "c418bb68-aeee-48d3-ad77-59db50fd533a",
                    "name": "Paint the Last (Good) Potato!",
                    "amount": {
                        "value": "500",
                        "currency": "USD"
                    },
                    "inserted_at": "2026-11-17T20:07:38Z",
                    "updated_at": "2026-11-17T20:19:57Z",
                    "legacy_id": 497093,
                    "reached": false
                }
            ],
            "donationMatches": {
                "41afc6d2-2f2e-49bc-aca3-14e03445e5f8": {
                    "active": false,
                    "id": "41afc6d2-2f2e-49bc-aca3-14e03445e5f8",
                    "amount": {
                        "value": "250.00",
                        "currency": "USD"
                    },
                    "inserted_at": "2026-11-28T03:02:29.694183Z",
                    "updated_at": "2026-11-28T07:02:59.432848Z",
                    "starts_at": "2026-11-28T07:02:59.387030Z",
                    "completed_at": "2026-11-28T07:02:59.404034Z",
                    "donation_id": "bf86759c-34fa-4b18-83d1-b2fc2ebbf350",
                    "ends_at": "2026-11-28T07:02:59.387030Z",
                    "match_type": "paid_all",
                    "started_at_amount": {
                        "value": "26.00",
                        "currency": "USD"
                    },
                    "pledged_amount": {
                        "value": "250.00",
                        "currency": "USD"
                    },
                    "total_amount_raised": {
                        "value": "160.00",
                        "currency": "USD"
                    },
                    "matched_by": "Rokhound42"
                }
            },
            "lastDonationMatchUpdate": "2026-11-28T07:02:59.432848Z",
            "ids": [
                "739cab19-df0a-4f37-b5a1-4d83c63fa47d",
                "777b0ea2-b58a-45fc-888e-a48ded7c2e0e",
                "075ad694-ea99-4adf-b4b5-77c6a660b62b",
                "ecf7b850-7f9a-4d43-ae2b-da6646ecb2a8",
                "c19d5a95-c5ae-44c8-a2a0-fbcaccdd7eab",
                "b54aa8a6-661d-47de-b7d8-aaaf8c7f5bdf",
                "a67a7fa7-feef-41a2-9c04-5cd125600e9e",
                "c7be4522-6dcf-4b1f-ac11-e2e5cbbe89fd",
                "b567d3ad-3e34-47d5-b46b-d6fe455cec5c",
                "1ce8545e-9493-48c8-9a4e-547fbbd410af"
            ],
            "lastDonationDate": "2026-11-28T06:56:47.696837Z"
        }
    }
};