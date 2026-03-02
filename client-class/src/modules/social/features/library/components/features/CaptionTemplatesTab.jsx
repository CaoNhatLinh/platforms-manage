import React, { Component } from "react";
import { toast } from "react-hot-toast";
import {
  HiOutlinePlus,
  HiOutlineStar,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineDocumentDuplicate,
  HiOutlineClipboardDocument,
  HiOutlineTag,
  HiFaceSmile,
  HiHashtag,
  HiSparkles,
  HiEye,
} from "react-icons/hi2";
import { MdTextSnippet } from "react-icons/md";
import {
  Button,
  Card,
  SearchInput,
  AutocompleteSearchInput,
  EmptyState,
  Badge,
  Dropdown,
  ConfirmationModal,
} from "@/shared/components/ui";
import { captionTemplateService } from "@/shared/services";
import RichTextEditor from "@/shared/components/RichTextEditor/RichTextEditor";
import EmojiPicker from "emoji-picker-react";
import HashtagManager from "@/modules/social/features/posts/components/editor/HashtagManager";
import AIResultPreviewModal from "@/modules/social/features/posts/components/modals/AIResultPreviewModal";
import FloatingAIMenu from "@/modules/social/features/posts/components/editor/FloatingAIMenu";
import { aiService } from "@/shared/services/aiService";
import { logError } from "@/shared/utils/logger";

// Import sub-components
import TemplateList from "./components/TemplateList";
import TemplateDetail from "./components/TemplateDetail";
import TemplateForm from "./components/TemplateForm";

class CaptionTemplatesTab extends Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this.state = {
      templates: [],
      tags: [],
      isLoading: true,

      searchQuery: "",
      categoryFilter: props.categoryFilter || null,
      showFavoritesOnly: false,
      sortBy: "createdAt",
      sortDir: "desc",

      selectedTemplate: null,
      isEditing: false,
      isCreating: false,

      formData: {
        name: "",
        content: "",
        hashtags: [],
        category: "",
        tags: [],
      },
      newHashtag: "",
      newTag: "",

      isDeleteConfirmationOpen: false,
      deleteTemplateId: null,

      // New features state
      showEmojiPicker: false,
      showHashtagManager: false,
      showPreview: false,
      selectionMenu: null,
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
        actionType: null,
        actionParam: null,
      },
      isEnhancing: false,
    };
    this.richTextRef = React.createRef();
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadTemplates();
    this.loadTags();
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  componentDidUpdate(prevProps) {
    if (prevProps.categoryFilter !== this.props.categoryFilter) {
      this.setState(
        { categoryFilter: this.props.categoryFilter },
        this.loadTemplates,
      );
    }
  }

  loadTemplates = async () => {
    const { searchQuery, categoryFilter, showFavoritesOnly, sortBy, sortDir } =
      this.state;
    this.setState({ isLoading: true });

    try {
      const response = await captionTemplateService.getTemplates({
        search: searchQuery || undefined,
        category: categoryFilter || undefined,
        isFavorite: showFavoritesOnly ? true : undefined,
        sortBy,
        sortDir,
      });

      if (response.success) {
        if (this._isMounted) {
          this.setState({ templates: response.data || [], isLoading: false });
        }
      } else {
        if (this._isMounted) {
          this.setState({ templates: [], isLoading: false });
        }
      }
    } catch (error) {
      logError("Error loading templates", error);
      toast.error("Failed to load templates");
      if (this._isMounted) {
        this.setState({ isLoading: false });
      }
    }
  };

  loadTags = async () => {
    try {
      const response = await captionTemplateService.getTags();
      if (response.success && this._isMounted) {
        this.setState({ tags: response.data || [] });
      }
    } catch (error) {
      logError("Failed to load tags", error);
    }
  };

  handleSearch = (query) => {
    this.setState({ searchQuery: query }, () => this.loadTemplates());
  };

  handleToggleFavorites = () => {
    this.setState(
      (prev) => ({
        showFavoritesOnly: !prev.showFavoritesOnly,
      }),
      () => this.loadTemplates(),
    );
  };

  handleSelectTemplate = (template) => {
    this.setState({
      selectedTemplate: template,
      isEditing: false,
      isCreating: false,
    });
  };

  handleBackToList = () => {
    this.setState({
      selectedTemplate: null,
      isEditing: false,
      isCreating: false,
    });
  };

  handleCreate = () => {
    this.setState({
      isCreating: true,
      isEditing: false,
      selectedTemplate: null,
      formData: {
        name: "",
        content: "",
        hashtags: [],
        category: this.state.categoryFilter || "",
        tags: [],
      },
    });
  };

  handleEdit = (template) => {
    const targetTemplate = template || this.state.selectedTemplate;
    if (!targetTemplate) return;

    this.setState({
      selectedTemplate: targetTemplate,
      isEditing: true,
      isCreating: false,
      formData: {
        name: targetTemplate.name,
        content: targetTemplate.content,
        hashtags: targetTemplate.hashtags || [],
        category: targetTemplate.category || "",
        tags: targetTemplate.tags || [],
      },
    });
  };

  handleCancel = () => {
    this.setState({
      isEditing: false,
      isCreating: false,
    });
  };

  handleSave = async () => {
    const { formData, selectedTemplate, isCreating } = this.state;

    if (!formData.name.trim() || !formData.content.trim()) {
      toast.error("Please enter name and content");
      return;
    }

    try {
      let result;
      if (isCreating) {
        result = await captionTemplateService.createTemplate(formData);
      } else {
        result = await captionTemplateService.updateTemplate(
          selectedTemplate.id,
          formData,
        );
      }

      if (result.success) {
        toast.success(isCreating ? "Template created" : "Template updated");
        if (this._isMounted) {
          this.setState({
            isCreating: false,
            isEditing: false,
            selectedTemplate: result.data,
          });
        }
        this.loadTemplates();
        if (this.props.onCategoryChange) this.props.onCategoryChange();
      }
    } catch {
      toast.error("Error saving template");
    }
  };

  handleDelete = (templateId) => {
    this.setState({
      isDeleteConfirmationOpen: true,
      deleteTemplateId: templateId,
    });
  };

  handleConfirmDelete = async () => {
    const { deleteTemplateId } = this.state;

    try {
      const result = await captionTemplateService.delete(deleteTemplateId);
      if (result.success) {
        toast.success("Template deleted");
        if (this._isMounted) {
          this.setState((prev) => ({
            templates: prev.templates.filter((t) => t.id !== deleteTemplateId),
            selectedTemplate:
              prev.selectedTemplate?.id === deleteTemplateId
                ? null
                : prev.selectedTemplate,
            isDeleteConfirmationOpen: false,
            deleteTemplateId: null,
          }));
        }
      }
    } catch {
      toast.error("Error deleting template");
      if (this._isMounted) {
        this.setState({
          isDeleteConfirmationOpen: false,
          deleteTemplateId: null,
        });
      }
    }
  };

  handleToggleFavorite = async (template) => {
    try {
      const result = await captionTemplateService.toggleFavorite(template.id);
      if (result.success && this._isMounted) {
        this.setState((prev) => ({
          templates: prev.templates.map((t) =>
            t.id === template.id ? result.data : t,
          ),
          selectedTemplate:
            prev.selectedTemplate?.id === template.id
              ? result.data
              : prev.selectedTemplate,
        }));
      }
    } catch {
      toast.error("Error updating favorite status");
    }
  };

  handleDuplicate = async (template) => {
    const targetId = template?.id || this.state.selectedTemplate?.id;
    if (!targetId) return;

    try {
      const result = await captionTemplateService.duplicateTemplate(targetId);
      if (result.success) {
        toast.success("Template duplicated");
        this.loadTemplates();
      }
    } catch {
      toast.error("Error duplicating template");
    }
  };

  handleRecordUsage = async (templateId) => {
    try {
      await captionTemplateService.recordUsage(templateId);
      this.loadTemplates();
    } catch (error) {
      logError("Failed to record usage", error);
    }
  };

  handleFormChange = (field, value) => {
    this.setState((prev) => ({
      formData: { ...prev.formData, [field]: value },
    }));
  };

  handleSelectionChange = (text, range) => {
    if (!text || text.trim().length === 0) {
      this.setState({ selectionMenu: null });
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.setState({
        selectionMenu: {
          x: rect.left,
          y: rect.bottom + 8,
          text,
        },
      });
    }
  };

  handleAIAction = async (action, param) => {
    const { selectionMenu } = this.state;
    const text = selectionMenu?.text;
    if (!text) return;

    if (this._isMounted) {
      this.setState({
        selectionMenu: null,
        aiResultModal: {
          isOpen: true,
          isLoading: true,
          originalText: text,
          resultText: null,
          actionType: action,
          actionParam: param,
        },
      });
    }

    try {
      let result = "";

      if (action === "translate") {
        const res = await aiService.translateText(text, param);
        result = res.translatedText;
      } else if (action === "hashtag") {
        const res = await aiService.generateHashtags({
          text,
          platform: "facebook",
          count: 5,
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
        const res = await aiService.enhanceText(text, action, options);
        result = res.enhancedText;
      }

      if (this._isMounted) {
        this.setState({
          aiResultModal: {
            ...this.state.aiResultModal,
            isLoading: false,
            resultText: result,
          },
        });
      }
    } catch {
      toast.error("AI enhancement failed");
      if (this._isMounted) {
        this.setState({
          aiResultModal: {
            ...this.state.aiResultModal,
            isLoading: false,
            isOpen: false,
          },
        });
      }
    }
  };

  handleAIResultApply = (resultText) => {
    this.handleFormChange("content", resultText);
    this.setState({
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
        actionType: null,
        actionParam: null,
      },
    });
  };

  handleAIResultClose = () => {
    this.setState({
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
        actionType: null,
        actionParam: null,
      },
    });
  };

  handleEmojiClick = (emojiData) => {
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(emojiData.emoji);
    } else {
      const currentContent = this.state.formData.content;
      const newContent = currentContent + emojiData.emoji;
      this.handleFormChange("content", newContent);
    }
    this.setState({ showEmojiPicker: false });
  };

  handleHashtagSelect = (hashtags) => {
    const currentHashtags = this.state.formData.hashtags;
    const newHashtags = [
      ...new Set([
        ...currentHashtags,
        ...hashtags.map((h) => h.replace(/^#/, "")),
      ]),
    ];
    this.handleFormChange("hashtags", newHashtags);
    this.setState({ showHashtagManager: false });
  };

  render() {
    const {
      templates,
      isLoading,
      selectedTemplate,
      isEditing,
      isCreating,
      showFavoritesOnly,
    } = this.state;
    const { categories = [] } = this.props;

    const categoryNames = categories.map((c) =>
      typeof c === "string" ? c : c.name,
    );

    return (
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col bg-white">
        <div className="flex-1 flex flex-col min-h-0">
          {isEditing || isCreating ? (
            <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
              <div className="w-full h-full">
                <TemplateForm
                  isCreating={isCreating}
                  formData={this.state.formData}
                  newHashtag={this.state.newHashtag}
                  newTag={this.state.newTag}
                  categories={categoryNames}
                  showEmojiPicker={this.state.showEmojiPicker}
                  showHashtagManager={this.state.showHashtagManager}
                  showPreview={this.state.showPreview}
                  richTextRef={this.richTextRef}
                  onFormChange={this.handleFormChange}
                  onEmojiClick={this.handleEmojiClick}
                  onHashtagSelect={this.handleHashtagSelect}
                  onToggleEmojiPicker={() =>
                    this.setState({
                      showEmojiPicker: !this.state.showEmojiPicker,
                    })
                  }
                  onToggleHashtagManager={() =>
                    this.setState({
                      showHashtagManager: !this.state.showHashtagManager,
                    })
                  }
                  onTogglePreview={() =>
                    this.setState({ showPreview: !this.state.showPreview })
                  }
                  onSelectionChange={this.handleSelectionChange}
                  onSave={this.handleSave}
                  onCancel={this.handleBackToList}
                  onAIAction={this.handleAIAction}
                />
              </div>
            </div>
          ) : selectedTemplate ? (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
              <div className="w-full flex-1 flex flex-col p-6">
                <TemplateDetail
                  template={selectedTemplate}
                  onEdit={this.handleEdit}
                  onDuplicate={this.handleDuplicate}
                  onDelete={this.handleDelete}
                  onToggleFavorite={this.handleToggleFavorite}
                  onCopy={this.handleRecordUsage}
                  onBack={this.handleBackToList}
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0 p-6">
              <TemplateList
                templates={templates}
                isLoading={isLoading}
                selectedTemplate={selectedTemplate}
                showFavoritesOnly={showFavoritesOnly}
                onSearch={this.handleSearch}
                onToggleFavorites={this.handleToggleFavorites}
                onTemplateSelect={this.handleSelectTemplate}
                onTemplateEdit={this.handleEdit}
                onTemplateDuplicate={this.handleDuplicate}
                onTemplateDelete={this.handleDelete}
                minItemsCount={12}
                onToggleFavorite={this.handleToggleFavorite}
                onRecordUsage={this.handleRecordUsage}
                onCreateNew={this.handleCreate}
              />
            </div>
          )}
        </div>

        {/* Overlays */}
        {this.state.selectionMenu && (
          <FloatingAIMenu
            position={this.state.selectionMenu}
            onAction={this.handleAIAction}
            onClose={() => this.setState({ selectionMenu: null })}
          />
        )}

        {this.state.showHashtagManager && (
          <HashtagManager
            isOpen={this.state.showHashtagManager}
            onClose={() => this.setState({ showHashtagManager: false })}
            onSelect={this.handleHashtagSelect}
            platform="facebook"
          />
        )}

        <AIResultPreviewModal
          isOpen={this.state.aiResultModal.isOpen}
          isLoading={this.state.aiResultModal.isLoading}
          originalText={this.state.aiResultModal.originalText}
          resultText={this.state.aiResultModal.resultText}
          actionType={this.state.aiResultModal.actionType}
          actionParam={this.state.aiResultModal.actionParam}
          onApply={this.handleAIResultApply}
          onClose={this.handleAIResultClose}
        />

        <ConfirmationModal
          isOpen={this.state.isDeleteConfirmationOpen}
          onClose={() =>
            this.setState({
              isDeleteConfirmationOpen: false,
              deleteTemplateId: null,
            })
          }
          onConfirm={this.handleConfirmDelete}
          title="Delete Template"
          message="Are you sure you want to permanently remove this template? This action cannot be undone."
          confirmText="Delete Template"
          variant="danger"
        />
      </div>
    );
  }
}

export default CaptionTemplatesTab;
