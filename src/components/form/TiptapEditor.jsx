import React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  FaBold,
  FaItalic,
  FaStrikethrough,
  FaHeading,
  FaList,
  FaListOl,
  FaLink,
  FaUndo,
  FaRedo,
  FaCode,
  FaAlignLeft,
  FaAlignCenter,
  FaAlignRight,
  FaParagraph,
} from "react-icons/fa";

const TiptapEditor = ({ value, onChange, label, name }) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: {
          HTMLAttributes: {
            class: "list-disc list-inside",
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: "list-decimal list-inside",
          },
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-500 underline cursor-pointer",
        },
      }),
      Placeholder.configure({
        placeholder: "Write something ...",
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => {
      onChange?.({
        target: {
          name,
          value: editor.getHTML(),
        },
      });
    },
  });

  if (!editor) {
    return null;
  }

  const addLink = () => {
    const url = window.prompt("Enter URL");
    if (url) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          {label}
        </label>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 p-2 bg-gray-100 dark:bg-dark_bg_3 border border-gray-300 dark:border-gray-600 rounded-t-lg">
        {/* Undo/Redo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().chain().focus().undo().run()}
          className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition disabled:opacity-50"
          title="Undo"
        >
          <FaUndo size={14} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().chain().focus().redo().run()}
          className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition disabled:opacity-50"
          title="Redo"
        >
          <FaRedo size={14} />
        </button>

        <div className="w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>

        {/* Text Segments */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive("paragraph")
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Paragraph"
        >
          <FaParagraph size={14} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-1.5 px-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition text-xs font-bold ${
            editor.isActive("heading", { level: 1 })
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Heading 1"
        >
          H1
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-1.5 px-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition text-xs font-bold ${
            editor.isActive("heading", { level: 2 })
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Heading 2"
        >
          H2
        </button>

        <div className="w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>

        {/* Text Formatting */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={!editor.can().chain().focus().toggleBold().run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive("bold")
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Bold"
        >
          <FaBold size={14} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={!editor.can().chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive("italic")
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Italic"
        >
          <FaItalic size={14} />
        </button>

        <div className="w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>

        {/* Alignment */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive({ textAlign: "left" })
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Align Left"
        >
          <FaAlignLeft size={14} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive({ textAlign: "center" })
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Align Center"
        >
          <FaAlignCenter size={14} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive({ textAlign: "right" })
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Align Right"
        >
          <FaAlignRight size={14} />
        </button>

        <div className="w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>

        {/* Lists */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive("bulletList")
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Bullet List"
        >
          <FaList size={14} />
        </button>

        {/* Link */}
        <button
          type="button"
          onClick={addLink}
          className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition ${
            editor.isActive("link")
              ? "bg-gray-300 dark:bg-gray-600 text-blue-600"
              : "text-gray-700 dark:text-gray-300"
          }`}
          title="Add Link"
        >
          <FaLink size={14} />
        </button>
      </div>

      {/* Editor Content */}
      <div 
        className="border border-t-0 border-gray-300 dark:border-gray-600 rounded-b-lg overflow-hidden cursor-text"
        onClick={() => editor.chain().focus().run()}
      >
        <style dangerouslySetInnerHTML={{ __html: `
          .ProseMirror {
            min-height: 250px;
            padding: 0.75rem;
            outline: none;
          }
          .ProseMirror p.is-editor-empty:first-child::before {
            content: attr(data-placeholder);
            float: left;
            color: #adb5bd;
            pointer-events: none;
            height: 0;
          }
        `}} />
        <EditorContent
          editor={editor}
          className="prose prose-sm dark:prose-invert max-w-none bg-white dark:bg-dark_bg_2 text-gray-900 dark:text-gray-100"
        />
      </div>
    </div>
  );
};

export default TiptapEditor;
