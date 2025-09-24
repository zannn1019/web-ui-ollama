// composables/useExport.ts
import type { Conversation, ExportOptions } from "~/types";
import { format } from "date-fns";

export const useExport = () => {
  const exportConversation = async (
    conversation: Conversation,
    options: ExportOptions
  ): Promise<void> => {
    switch (options.format) {
      case "json":
        await exportAsJSON(conversation, options);
        break;
      case "markdown":
        await exportAsMarkdown(conversation, options);
        break;
      case "pdf":
        await exportAsPDF(conversation, options);
        break;
    }
  };

  // JSON Export
  const exportAsJSON = async (
    conversation: Conversation,
    options: ExportOptions
  ) => {
    if (!process.client) return;

    const data = {
      title: conversation.title,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      model: conversation.model,
      messages: conversation.messages.map((m) => ({
        role: m.role,
        content: m.content,
        ...(options.includeTimestamps && { timestamp: m.timestamp }),
      })),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${conversation.title.replace(/[^a-z0-9]/gi, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Markdown Export
  const exportAsMarkdown = async (
    conversation: Conversation,
    options: ExportOptions
  ) => {
    if (!process.client) return;

    let markdown = `# ${conversation.title}\n\n`;

    if (options.includeTimestamps) {
      markdown += `**Created:** ${format(conversation.createdAt, "PPP")}\n`;
      markdown += `**Updated:** ${format(conversation.updatedAt, "PPP")}\n`;
      markdown += `**Model:** ${conversation.model}\n\n`;
    }

    markdown += "---\n\n";

    conversation.messages.forEach((message) => {
      const role = message.role === "user" ? "👤 **User**" : "🤖 **Assistant**";
      markdown += `## ${role}\n\n`;
      if (options.includeTimestamps) {
        markdown += `*${format(message.timestamp, "PPp")}*\n\n`;
      }
      markdown += `${message.content}\n\n`;
    });

    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${conversation.title.replace(/[^a-z0-9]/gi, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // PDF Export (SSR-safe)
  const exportAsPDF = async (
    conversation: Conversation,
    options: ExportOptions
  ) => {
    if (!process.client) return;

    // Dynamic imports
    const [{ jsPDF }, html2canvasModule] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);
    const html2canvas = html2canvasModule.default;

    // Create temporary container
    const container = document.createElement("div");
    container.style.cssText = `
      position: absolute;
      left: -9999px;
      top: 0;
      width: 800px;
      padding: 40px;
      background: white;
      color: black;
      font-family: system-ui, sans-serif;
      line-height: 1.6;
    `;

    // Build HTML content
    let html = `<h1 style="margin-bottom: 20px; color: #1f2937;">${conversation.title}</h1>`;

    if (options.includeTimestamps) {
      html += `
        <div style="margin-bottom: 30px; color: #6b7280; font-size: 14px;">
          <p><strong>Created:</strong> ${format(
            conversation.createdAt,
            "PPP"
          )}</p>
          <p><strong>Updated:</strong> ${format(
            conversation.updatedAt,
            "PPP"
          )}</p>
          <p><strong>Model:</strong> ${conversation.model}</p>
        </div>
      `;
    }

    conversation.messages.forEach((message) => {
      const bgColor = message.role === "user" ? "#f3f4f6" : "#ffffff";
      const borderColor = message.role === "user" ? "#d1d5db" : "#e5e7eb";

      html += `
        <div style="
          margin-bottom: 20px;
          padding: 20px;
          background-color: ${bgColor};
          border: 1px solid ${borderColor};
          border-radius: 8px;
        ">
          <div style="
            font-weight: bold;
            margin-bottom: 10px;
            color: #374151;
            display: flex;
            align-items: center;
          ">
            ${message.role === "user" ? "👤 User" : "🤖 Assistant"}
            ${
              options.includeTimestamps
                ? `<span style="margin-left: auto; font-weight: normal; font-size: 12px; color: #6b7280;">
                ${format(message.timestamp, "PPp")}
              </span>`
                : ""
            }
          </div>
          <div style="white-space: pre-wrap; color: #1f2937;">
            ${message.content.replace(/\n/g, "<br>")}
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
    document.body.appendChild(container);

    try {
      const canvas = await html2canvas(container, {
        useCORS: true,
        allowTaint: true,
        scale: 1,
      });
      const pdf = new jsPDF("p", "mm", "a4");
      const imgData = canvas.toDataURL("image/png");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${conversation.title.replace(/[^a-z0-9]/gi, "_")}.pdf`);
    } finally {
      document.body.removeChild(container);
    }
  };

  return {
    exportConversation,
  };
};
