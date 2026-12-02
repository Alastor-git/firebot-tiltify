import { tiltifyPollService, tiltifyIntegration } from "@/services";
import { TiltifyDonationMatch } from "@/types/donation-match";
import { ReplaceVariable } from "@crowbartools/firebot-types";
import { OutputDataType } from "@shared/variable-constants";


export const TiltifyDonationMatchGetActiveIdsVariable: ReplaceVariable = {
    definition: {
        handle: "tiltifyDonationMatchGetActiveIds",
        usage: "tiltifyDonationMatchGetActiveIds",
        description: "The Array of Ids of the active donation matches known for the active campaign. Null if the campaign is not being polled. ",
        possibleDataOutput: [OutputDataType.ARRAY, OutputDataType.NULL]
    },
    evaluator: function (): string[] | null {
        const campaignId: string = tiltifyIntegration().tiltifySettings?.campaignSettings.campaignId ?? "";
        const pollerData = tiltifyPollService().pollerData;

        if (!(campaignId in pollerData)) {
            return null;
        }

        const donationMatches: TiltifyDonationMatch[] = Object.values(pollerData[campaignId].donationMatches);
        return donationMatches.filter(match => match.active).map(match => match.id);
    }
};