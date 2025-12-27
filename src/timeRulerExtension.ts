/**
 * CodeMirror 6 时间标尺扩展
 */

import { EditorView, WidgetType, Decoration, DecorationSet } from '@codemirror/view';
import { ViewPlugin, ViewUpdate } from '@codemirror/view';
import type { Extension } from '@codemirror/state';
import {
	calculateCumulativeTimes,
	formatTime,
	TimeRulerSettings,
	DEFAULT_SETTINGS,
} from './timeCalculator';

/**
 * 当前设置
 */
let currentSettings: TimeRulerSettings = { ...DEFAULT_SETTINGS };

/**
 * 当前文件的标签
 */
let currentFileTags: string[] = [];

/**
 * 时间标记 Widget
 */
class TimeMarkerWidget extends WidgetType {
	constructor(
		private time: number,
		private format: 'mm:ss' | 'ss'
	) {
		super();
	}

	eq(other: TimeMarkerWidget): boolean {
		return this.time === other.time && this.format === other.format;
	}

	toDOM(): HTMLElement {
		const span = document.createElement('span');
		span.className = 'time-ruler-marker';
		span.textContent = ' [' + formatTime(this.time, this.format) + ']';
		span.style.fontSize = '10px';
		span.style.color = '#999999';
		span.style.margin = '0 0 0 8px';
		return span;
	}

	ignoreEvent(): boolean {
		return false;
	}
}

/**
 * 更新设置
 */
export function updateGlobalSettings(settings: TimeRulerSettings): void {
	currentSettings = { ...settings };
}

/**
 * 更新当前文件标签
 */
export function updateCurrentFileTags(tags: string[]): void {
	currentFileTags = tags;
}

/**
 * 检查是否有必需的标签
 */
function hasRequiredTag(): boolean {
	const tag = currentSettings.requiredTag?.trim();
	if (!tag) return true;
	return currentFileTags.some(t => t === tag || t.toLowerCase() === tag.toLowerCase());
}

/**
 * 检查行是否为空
 */
function isEmptyLine(line: string): boolean {
	return line.trim() === '';
}

/**
 * 检测 YAML frontmatter 结束行
 */
function detectYamlEndLine(lines: string[]): number {
	if (lines.length === 0) return 0;
	const firstLine = lines[0];
	if (!firstLine || firstLine.trim() !== '---') return 0;

	for (let i = 1; i < lines.length; i++) {
		const line = lines[i];
		if (line && line.trim() === '---') {
			return i + 1;
		}
	}

	return 0;
}

/**
 * 时间标尺 ViewPlugin
 */
const timeRulerPlugin = ViewPlugin.fromClass(
	class {
		decorations: DecorationSet = Decoration.none;

		constructor(view: EditorView) {
			this.decorations = this.buildDecorations(view);
		}

		update(update: ViewUpdate): void {
			if (update.docChanged || update.viewportChanged) {
				this.decorations = this.buildDecorations(update.view);
			}
		}

		buildDecorations(view: EditorView): DecorationSet {
			if (!currentSettings.showTimeRuler || !hasRequiredTag()) {
				return Decoration.none;
			}

			const ranges = [];
			const doc = view.state.doc;

			// 构建行数组
			const lines: string[] = [];
			for (let i = 1; i <= doc.lines; i++) {
				lines.push(doc.line(i).text);
			}

			// 检测 YAML
			const yamlEndLine = detectYamlEndLine(lines);

			// 过滤 YAML 区域
			let contentLines: string[];
			if (yamlEndLine > 0) {
				contentLines = lines.slice(yamlEndLine - 1);
			} else {
				contentLines = lines;
			}

			// 计算时间
			const times = calculateCumulativeTimes(contentLines, currentSettings);

			// 用于跟踪实际显示的内容行计数
			let displayCounter = 0;

			// 为每一行创建装饰器
			for (let i = 1; i <= doc.lines; i++) {
				const line = doc.line(i);

				// 跳过 YAML
				if (yamlEndLine > 0 && i < yamlEndLine) {
					continue;
				}

				// 计算内容索引
				let contentIndex: number;
				if (yamlEndLine > 0) {
					contentIndex = i - yamlEndLine;
				} else {
					contentIndex = i - 1;
				}

				if (contentIndex < 0 || contentIndex >= times.length) {
					continue;
				}

				// 检查空行
				if (currentSettings.skipEmptyLines && isEmptyLine(line.text)) {
					continue;
				}

				// 基于实际显示行数的间隔检查
				if (currentSettings.showInterval > 1 && displayCounter % currentSettings.showInterval !== 0) {
					displayCounter++;
					continue;
				}

				displayCounter++;
				const time = times[contentIndex] ?? 0;
				const widget = new TimeMarkerWidget(time, currentSettings.timeFormat);
				const decoration = Decoration.widget({ widget, side: 1 });
				ranges.push(decoration.range(line.to));
			}

			console.log('TimeRuler: Displayed', ranges.length, 'time markers');

			return Decoration.set(ranges);
		}
	},
	{
		decorations: (v) => v.decorations,
	}
);

/**
 * 创建扩展
 */
export function createTimeRulerExtension(settings: TimeRulerSettings): Extension {
	currentSettings = { ...settings };
	return [timeRulerPlugin];
}
