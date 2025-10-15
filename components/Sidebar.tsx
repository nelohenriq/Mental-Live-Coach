/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import {
  FunctionCall,
  KnowledgeDocument,
  useUI,
  useTools,
  useKnowledgeBaseStore,
} from '@/lib/state';
import c from 'classnames';
import { useEffect, useState } from 'react';
import ToolEditorModal from './ToolEditorModal';
import Modal from './Modal';

type KnowledgeEditorModalProps = {
  doc: KnowledgeDocument | null;
  onClose: () => void;
  onSave: (updatedDoc: KnowledgeDocument) => void;
};

function KnowledgeEditorModal({
  doc,
  onClose,
  onSave,
}: KnowledgeEditorModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (doc) {
      setTitle(doc.title);
      setContent(doc.content);
    } else {
      setTitle('');
      setContent('');
    }
  }, [doc]);

  const handleSave = () => {
    onSave({
      ...(doc || {
        id: crypto.randomUUID(),
        isEnabled: true,
      }),
      title,
      content,
    });
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <div className="knowledge-editor-modal">
        <h2>{doc ? 'Edit' : 'Add'} Document</h2>
        <div className="form-field">
          <label htmlFor="doc-title">Title</label>
          <input
            id="doc-title"
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g., Cognitive Reframing Techniques"
          />
        </div>
        <div className="form-field">
          <label htmlFor="doc-content">Content</label>
          <textarea
            id="doc-content"
            value={content}
            onChange={e => setContent(e.target.value)}
            rows={10}
            placeholder="Enter the document content here..."
          />
        </div>
        <div className="modal-actions">
          <button onClick={onClose} className="cancel-button">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="save-button"
            disabled={!title || !content}
          >
            Save
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function Sidebar() {
  const { isSidebarOpen, toggleSidebar } = useUI();
  const { tools, toggleTool, addTool, removeTool, updateTool } = useTools();
  const { documents, addDocument, removeDocument, updateDocument, toggleDocument } =
    useKnowledgeBaseStore();

  const [editingTool, setEditingTool] = useState<FunctionCall | null>(null);
  const [editingDoc, setEditingDoc] = useState<KnowledgeDocument | null>(null);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);

  const handleSaveTool = (updatedTool: FunctionCall) => {
    if (editingTool) {
      updateTool(editingTool.name, updatedTool);
    }
    setEditingTool(null);
  };

  const handleOpenDocModal = (doc: KnowledgeDocument | null = null) => {
    setEditingDoc(doc);
    setIsDocModalOpen(true);
  };

  const handleSaveDoc = (docToSave: KnowledgeDocument) => {
    const isNew = !documents.some(d => d.id === docToSave.id);
    if (isNew) {
      addDocument(docToSave);
    } else {
      updateDocument(docToSave.id, docToSave);
    }
  };

  return (
    <>
      <aside className={c('sidebar', { open: isSidebarOpen })}>
        <div className="sidebar-header">
          <h3>Settings</h3>
          <button onClick={toggleSidebar} className="close-button">
            <span className="icon">close</span>
          </button>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-section">
            <h4 className="sidebar-section-title">Tools</h4>
            <div className="tools-list">
              {tools.map(tool => (
                <div key={tool.name} className="tool-item">
                  <label className="tool-checkbox-wrapper">
                    <input
                      type="checkbox"
                      id={`tool-checkbox-${tool.name}`}
                      checked={tool.isEnabled}
                      onChange={() => toggleTool(tool.name)}
                    />
                    <span className="checkbox-visual"></span>
                  </label>
                  <label
                    htmlFor={`tool-checkbox-${tool.name}`}
                    className="tool-name-text"
                  >
                    {tool.name}
                  </label>
                  <div className="tool-actions">
                    <button
                      onClick={() => setEditingTool(tool)}
                      aria-label={`Edit ${tool.name}`}
                    >
                      <span className="icon">edit</span>
                    </button>
                    <button
                      onClick={() => removeTool(tool.name)}
                      aria-label={`Delete ${tool.name}`}
                    >
                      <span className="icon">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={addTool} className="add-tool-button">
              <span className="icon">add</span> Add function call
            </button>
          </div>
          <div className="sidebar-section">
            <h4 className="sidebar-section-title">Knowledge Base</h4>
            <div className="tools-list">
              {documents.map(doc => (
                <div key={doc.id} className="tool-item">
                  <label className="tool-checkbox-wrapper">
                    <input
                      type="checkbox"
                      id={`doc-checkbox-${doc.id}`}
                      checked={doc.isEnabled}
                      onChange={() => toggleDocument(doc.id)}
                    />
                    <span className="checkbox-visual"></span>
                  </label>
                  <label
                    htmlFor={`doc-checkbox-${doc.id}`}
                    className="tool-name-text"
                  >
                    {doc.title}
                  </label>
                  <div className="tool-actions">
                    <button
                      onClick={() => handleOpenDocModal(doc)}
                      aria-label={`Edit ${doc.title}`}
                    >
                      <span className="icon">edit</span>
                    </button>
                    <button
                      onClick={() => removeDocument(doc.id)}
                      aria-label={`Delete ${doc.title}`}
                    >
                      <span className="icon">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => handleOpenDocModal(null)}
              className="add-tool-button"
            >
              <span className="icon">add</span> Add document
            </button>
          </div>
        </div>
      </aside>
      {editingTool && (
        <ToolEditorModal
          tool={editingTool}
          onClose={() => setEditingTool(null)}
          onSave={handleSaveTool}
        />
      )}
      {isDocModalOpen && (
        <KnowledgeEditorModal
          doc={editingDoc}
          onClose={() => setIsDocModalOpen(false)}
          onSave={handleSaveDoc}
        />
      )}
    </>
  );
}