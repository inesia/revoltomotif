import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";

function isSafeHref(raw) {
  if (typeof raw !== "string") return false;
  const href = raw.trim();
  if (!href) return false;
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const parsed = new URL(href);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function serializeInline(nodes = []) {
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return " ";
      if (node.type !== "text" || typeof node.text !== "string") return "";
      let text = node.text;
      const marks = Array.isArray(node.marks) ? node.marks : [];
      for (const mark of marks) {
        if (mark.type === "bold") text = `**${text}**`;
        else if (mark.type === "italic") text = `*${text}*`;
        else if (mark.type === "link" && isSafeHref(mark.attrs?.href)) {
          text = `[${text}](${mark.attrs.href.trim()})`;
        }
      }
      return text;
    })
    .join("")
    .trim();
}

function serializeDocToBlocks(doc) {
  const blocks = [];
  const top = Array.isArray(doc?.content) ? doc.content : [];

  for (const node of top) {
    if (node.type === "heading") {
      const level = node.attrs?.level === 3 ? 3 : 2;
      const text = serializeInline(node.content);
      if (text) blocks.push(`${"#".repeat(level)} ${text}`);
    } else if (node.type === "paragraph") {
      const text = serializeInline(node.content);
      if (text) blocks.push(text);
    } else if (node.type === "blockquote") {
      const inner = (node.content ?? [])
        .map((child) => serializeInline(child.content))
        .filter(Boolean)
        .join(" ");
      if (inner) blocks.push(`> ${inner}`);
    } else if (node.type === "bulletList") {
      for (const item of node.content ?? []) {
        const line = (item.content ?? [])
          .map((child) => serializeInline(child.content))
          .filter(Boolean)
          .join(" ");
        if (line) blocks.push(`- ${line}`);
      }
    } else if (node.type === "orderedList") {
      let idx = 1;
      for (const item of node.content ?? []) {
        const line = (item.content ?? [])
          .map((child) => serializeInline(child.content))
          .filter(Boolean)
          .join(" ");
        if (line) {
          blocks.push(`${idx}. ${line}`);
          idx += 1;
        }
      }
    }
  }

  return blocks;
}

function parseInlineNodes(text) {
  const nodes = [];
  const pattern = /(\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: "text", text: text.slice(lastIndex, match.index) });
    }
    if (match[2] && match[3] && isSafeHref(match[3])) {
      nodes.push({
        type: "text",
        text: match[2],
        marks: [{ type: "link", attrs: { href: match[3].trim() } }],
      });
    } else if (match[4]) {
      nodes.push({
        type: "text",
        text: match[4],
        marks: [{ type: "bold" }],
      });
    } else if (match[5]) {
      nodes.push({
        type: "text",
        text: match[5],
        marks: [{ type: "italic" }],
      });
    } else {
      nodes.push({ type: "text", text: match[0] });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push({ type: "text", text: text.slice(lastIndex) });
  }
  return nodes;
}

function blocksToDoc(blocks) {
  const content = [];
  const list = Array.isArray(blocks) ? blocks : [];
  let i = 0;

  while (i < list.length) {
    const raw = String(list[i] ?? "").trim();
    if (!raw) {
      i += 1;
      continue;
    }

    if (raw.startsWith("## ")) {
      content.push({
        type: "heading",
        attrs: { level: 2 },
        content: parseInlineNodes(raw.slice(3).trim()),
      });
      i += 1;
    } else if (raw.startsWith("### ")) {
      content.push({
        type: "heading",
        attrs: { level: 3 },
        content: parseInlineNodes(raw.slice(4).trim()),
      });
      i += 1;
    } else if (raw.startsWith("> ")) {
      content.push({
        type: "blockquote",
        content: [
          {
            type: "paragraph",
            content: parseInlineNodes(raw.slice(2).trim()),
          },
        ],
      });
      i += 1;
    } else if (raw.startsWith("- ")) {
      const items = [];
      while (i < list.length && String(list[i] ?? "").trim().startsWith("- ")) {
        const line = String(list[i]).trim().slice(2).trim();
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: parseInlineNodes(line) }],
        });
        i += 1;
      }
      content.push({ type: "bulletList", content: items });
    } else if (/^\d+\.\s+/.test(raw)) {
      const items = [];
      while (i < list.length && /^\d+\.\s+/.test(String(list[i] ?? "").trim())) {
        const line = String(list[i]).trim().replace(/^\d+\.\s+/, "");
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: parseInlineNodes(line) }],
        });
        i += 1;
      }
      content.push({ type: "orderedList", content: items });
    } else {
      content.push({
        type: "paragraph",
        content: parseInlineNodes(raw),
      });
      i += 1;
    }
  }

  return {
    type: "doc",
    content: content.length ? content : [{ type: "paragraph" }],
  };
}

function create({ element, onUpdate, onSelectionUpdate }) {
  const editor = new Editor({
    element,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: false,
        validate: isSafeHref,
        HTMLAttributes: {
          rel: "noopener noreferrer",
        },
      }),
    ],
    content: { type: "doc", content: [{ type: "paragraph" }] },
    editorProps: {
      attributes: {
        class: "tiptap-prose",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Isi naskah artikel",
      },
    },
    onUpdate: () => onUpdate?.(),
    onSelectionUpdate: () => onSelectionUpdate?.(),
  });

  return {
    setBlocks(blocks) {
      editor.commands.setContent(blocksToDoc(blocks), { emitUpdate: false });
    },
    getBlocks() {
      return serializeDocToBlocks(editor.getJSON());
    },
    insertBlocks(blocks) {
      const nodes = blocks
        .map((text) => String(text ?? "").trim())
        .filter(Boolean)
        .map((text) => ({
          type: "paragraph",
          content: [{ type: "text", text }],
        }));
      if (!nodes.length) return;
      editor.chain().focus().insertContent(nodes).run();
    },
    focus() {
      editor.commands.focus();
    },
    isActive(name, attrs) {
      return editor.isActive(name, attrs);
    },
    toggleHeading(level) {
      editor.chain().focus().toggleHeading({ level }).run();
    },
    toggleBold() {
      editor.chain().focus().toggleBold().run();
    },
    toggleItalic() {
      editor.chain().focus().toggleItalic().run();
    },
    toggleBulletList() {
      editor.chain().focus().toggleBulletList().run();
    },
    toggleOrderedList() {
      editor.chain().focus().toggleOrderedList().run();
    },
    toggleBlockquote() {
      editor.chain().focus().toggleBlockquote().run();
    },
    setLink(url) {
      const trimmed = (url ?? "").trim();
      if (!trimmed) {
        editor.chain().focus().unsetLink().run();
        return true;
      }
      if (!isSafeHref(trimmed)) return false;
      editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
      return true;
    },
    getLink() {
      return editor.getAttributes("link")?.href ?? "";
    },
    undo() {
      editor.chain().focus().undo().run();
    },
    redo() {
      editor.chain().focus().redo().run();
    },
  };
}

window.RevoltEditor = { create, isSafeHref };
