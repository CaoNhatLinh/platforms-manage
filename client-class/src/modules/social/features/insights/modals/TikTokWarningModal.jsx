import React, { Component } from 'react';
import { FaTiktok } from 'react-icons/fa';
import { Button } from '../../shared/ui';
import ModalWrapper from '../../shared/ui/ModalWrapper';

/**
 * TikTokWarningModal — modal informing user that TikTok insights
 * are not available via API.
 *
 * Props:
 *   onClose        — close modal
 *   onOpenCreator   — open TikTok Creator Center
 */
class TikTokWarningModal extends Component {
  render() {
    return (
      <ModalWrapper
        isOpen
        onClose={this.props.onClose}
        size="md"
        backdrop="blur"
        showCloseButton={false}
        closeOnBackdrop={false}
      >
        <div className="p-6">
          <div className="flex items-start gap-5">
            <div className="flex-shrink-0 p-3 bg-[var(--color-secondary)] rounded-full">
              <FaTiktok className="w-6 h-6 text-[var(--color-text-main)]" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-2">
                TikTok Insights Not Available
              </h3>
              <div className="text-sm text-[var(--color-text-secondary)] space-y-3 leading-relaxed">
                <p>
                  TikTok API currently does not provide insights/analytics data
                  for third-party applications.
                </p>
                <div className="bg-[var(--color-background)] p-3 rounded-[var(--radius-lg)] border border-[var(--color-border)]">
                  <p className="font-semibold text-[var(--color-text-main)] mb-1">
                    Hidden Metrics:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-[var(--color-text-muted)]">
                    <li>Views, Likes, Comments, Shares</li>
                    <li>Engagement rate</li>
                  </ul>
                </div>
                <p>Please visit TikTok Creator Center for details.</p>
              </div>
              <div className="mt-6 flex gap-3">
                <Button
                  variant="outline"
                  onClick={this.props.onClose}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  onClick={this.props.onOpenCreator}
                  className="flex-1"
                >
                  Open Creator Center
                </Button>
              </div>
            </div>
          </div>
        </div>
      </ModalWrapper>
    );
  }
}

export default TikTokWarningModal;
