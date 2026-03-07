import React, { Component } from "react";

import {
  HiArrowTopRightOnSquare,
  HiCalendar,
  HiGlobeAlt,
  HiTicket,
} from "react-icons/hi2";

import { ToggleSwitch } from "../../../shared/ui";
import PlatformOptionsWrapper from "../../../shared/ui/PlatformOptionsWrapper";

const POST_TYPE_ICONS = {
  STANDARD: HiGlobeAlt,
  EVENT: HiCalendar,
  OFFER: HiTicket,
};

class GoogleOptions extends Component {
  handleTopicTypeChange = (e) => {
    const { setTopicType } = this.props;
    setTopicType(e.target.value);
  };

  handleEventChange = (field, value) => {
    const { event, setEvent } = this.props;
    setEvent({ ...event, [field]: value });
  };

  handleOfferChange = (field, value) => {
    const { offer, setOffer } = this.props;
    setOffer({ ...offer, [field]: value });
  };

  handleCtaChange = (field, value) => {
    const { cta, setCta } = this.props;
    setCta({ ...cta, [field]: value });
  };

  handleCtaEnabledChange = (checked) => {
    this.handleCtaChange("enabled", checked);
  };

  handleCtaActionTypeChange = (e) => {
    this.handleCtaChange("actionType", e.target.value);
  };

  handleCtaUrlChange = (e) => {
    this.handleCtaChange("url", e.target.value);
  };

  render() {
    const { topicType, cta, event, offer } = this.props;

    return (
      <PlatformOptionsWrapper
        title="Google Business Options"
        icon={HiGlobeAlt}
        badge={topicType}
        badgeColor="blue"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Post Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["STANDARD", "EVENT", "OFFER"].map((type) => {
                const Icon = POST_TYPE_ICONS[type];
                return (
                  <label
                    key={type}
                    className={`
                                            flex flex-col items-center gap-1.5 p-2.5 rounded-md border-2 cursor-pointer transition-all
                                            ${
                                              topicType === type
                                                ? "border-blue-500 bg-blue-50"
                                                : "border-slate-200 bg-white hover:border-blue-300"
                                            }
                                        `}
                  >
                    <input
                      type="radio"
                      name="topicType"
                      value={type}
                      checked={topicType === type}
                      onChange={this.handleTopicTypeChange}
                      className="sr-only"
                    />
                    <Icon
                      className={`w-4 h-4 ${topicType === type ? "text-blue-600" : "text-slate-500"}`}
                    />
                    <span
                      className={`text-[10px] font-semibold capitalize ${topicType === type ? "text-blue-900" : "text-slate-700"}`}
                    >
                      {type.toLowerCase()}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {topicType === "EVENT" && (
            <div className="space-y-2.5 p-3 bg-blue-50/50 rounded-md border border-blue-200">
              <div className="flex items-center gap-1.5">
                <HiCalendar className="w-3.5 h-3.5 text-blue-600" />
                <h4 className="text-xs font-semibold text-slate-800">
                  Event Details
                </h4>
              </div>
              <input
                type="text"
                placeholder="Event Title *"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-400"
                value={event?.title || ""}
                onChange={(e) =>
                  this.handleEventChange("title", e.target.value)
                }
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-1">
                    Start
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all"
                    value={event?.startDate || ""}
                    onChange={(e) =>
                      this.handleEventChange("startDate", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-1">
                    End
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all"
                    value={event?.endDate || ""}
                    onChange={(e) =>
                      this.handleEventChange("endDate", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {topicType === "OFFER" && (
            <div className="space-y-2.5 p-3 bg-blue-50/50 rounded-md border border-blue-200">
              <div className="flex items-center gap-1.5">
                <HiTicket className="w-3.5 h-3.5 text-blue-600" />
                <h4 className="text-xs font-semibold text-slate-800">
                  Offer Details
                </h4>
              </div>
              <input
                type="text"
                placeholder="Offer Title *"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-400"
                value={offer?.title || ""}
                onChange={(e) =>
                  this.handleOfferChange("title", e.target.value)
                }
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-1">
                    Start
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all"
                    value={offer?.startDate || ""}
                    onChange={(e) =>
                      this.handleOfferChange("startDate", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-1">
                    End
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all"
                    value={offer?.endDate || ""}
                    onChange={(e) =>
                      this.handleOfferChange("endDate", e.target.value)
                    }
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Coupon Code (Optional)"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-400"
                value={offer?.couponCode || ""}
                onChange={(e) =>
                  this.handleOfferChange("couponCode", e.target.value)
                }
              />
              <input
                type="url"
                placeholder="Redeem Link *"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-400"
                value={offer?.redeemUrl || ""}
                onChange={(e) =>
                  this.handleOfferChange("redeemUrl", e.target.value)
                }
              />
              <textarea
                placeholder="Terms & Conditions (Optional)"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all resize-none placeholder:text-slate-400"
                rows={2}
                value={offer?.termsConditions || ""}
                onChange={(e) =>
                  this.handleOfferChange("termsConditions", e.target.value)
                }
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Call to Action
            </label>
            <div className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-md hover:border-blue-300 transition-colors">
              <div className="flex items-center gap-2">
                <HiArrowTopRightOnSquare className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-medium text-slate-700">
                  Add Button
                </span>
              </div>
              <ToggleSwitch
                checked={cta?.enabled || false}
                onChange={this.handleCtaEnabledChange}
                color="blue"
                size="sm"
              />
            </div>
          </div>

          {cta?.enabled && (
            <div className="grid grid-cols-2 gap-2">
              <select
                className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all cursor-pointer"
                value={cta?.actionType || "LEARN_MORE"}
                onChange={this.handleCtaActionTypeChange}
              >
                <option value="BOOK">📅 Book</option>
                <option value="ORDER">🛒 Order</option>
                <option value="SHOP">🛍️ Buy</option>
                <option value="LEARN_MORE">📖 Learn More</option>
                <option value="SIGN_UP">✍️ Sign Up</option>
                <option value="CALL">📞 Call</option>
              </select>
              {cta?.actionType !== "CALL" && (
                <input
                  type="url"
                  placeholder="Button URL *"
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-400"
                  value={cta?.url || ""}
                  onChange={this.handleCtaUrlChange}
                />
              )}
            </div>
          )}

          <p className="text-[10px] text-slate-500 italic leading-snug">
            Note: Event and Offer posts require complete details to publish.
          </p>
        </div>
      </PlatformOptionsWrapper>
    );
  }
}

export default GoogleOptions;
