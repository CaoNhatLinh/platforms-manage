import { toast } from "react-hot-toast";

import { aiService } from "../../../../services/aiService";
import hashtagService from "../../../../services/hashtagService";
import { logError } from "../../../../utils/logger";
import { markdownToHtml } from "../../../../utils/markdownToHtml";

const HASHTAG_GENERATE_COUNT = 5;

/**
 * Get display title for AI result preview modal.
 */
export function getAIResultTitle(actionType, actionParam) {
  if (actionType === "rephrase") return "Rephrase Result";
  if (actionType === "translate") return `Translate to ${actionParam}`;
  if (actionType === "hashtag") return "Generated Hashtags";
  return "AI Enhanced Result";
}

/**
 * Execute an AI action (translate, hashtag, rephrase, tone, shorten, expand).
 * Returns { result, error } — pure async logic with no side-effects on state.
 */
export async function executeAIAction(action, param, text, platform, isRetry) {
  try {
    let result = "";

    if (action === "translate") {
      const res = await aiService.translateText(text, param);
      result = res.translatedText;
    } else if (action === "hashtag") {
      const res = await aiService.generateHashtags({
        text,
        platform,
        count: HASHTAG_GENERATE_COUNT,
      });
      const tags = res.hashtags
        .map((h) => (h.startsWith("#") ? h : `#${h}`))
        .join(" ");
      result = text + "\n\n" + tags;
    } else {
      let options = {};
      switch (action) {
        case "rephrase":
          options = { tone: "standard" };
          break;
        case "tone":
          options = { tone: param };
          break;
        case "shorten":
          options = { length: "shorter" };
          break;
        case "expand":
          options = { length: "longer" };
          break;
        default:
          break;
      }

      const res = await aiService.enhanceText({
        text,
        platform,
        options,
        regenerate: isRetry,
      });
      result = res.enhancedText;
    }

    return { result, error: null };
  } catch (error) {
    logError("[AI Action] Error", error);
    return {
      result: null,
      error:
        error.message ||
        "AI service is temporarily unavailable. Please try again.",
    };
  }
}

/**
 * Insert AI result text into the RichTextEditor via ref.
 * Returns true if insertion succeeded.
 */
export function insertAIResult(resultText, richTextRef) {
  if (resultText && richTextRef.current) {
    const html = markdownToHtml(resultText);
    richTextRef.current.replaceSelection(html);
    toast.success("Inserted!");
    return true;
  }
  return false;
}

/**
 * Save hashtags from AI result as a new hashtag group.
 */
export async function saveHashtagGroup(resultText, platform) {
  if (!resultText) return false;

  const hashtagMatch = resultText.match(/#\w+/g);
  if (!hashtagMatch || hashtagMatch.length === 0) {
    toast.error("No hashtags found to save");
    return false;
  }

  const groupName = window.prompt(
    "Enter hashtag group name:",
    "New hashtag group",
  );
  if (!groupName || !groupName.trim()) return false;

  try {
    await hashtagService.createGroup({
      name: groupName.trim(),
      tags: hashtagMatch,
      platform: platform || null,
    });
    toast.success("Hashtag group saved successfully!");
    return true;
  } catch (error) {
    logError("Save group failed", error);
    toast.error("Cannot save hashtag group");
    return false;
  }
}
