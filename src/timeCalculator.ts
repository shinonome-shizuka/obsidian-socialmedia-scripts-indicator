/**
 * 时间计算模块
 *
 * 用于计算口播视频的预估时长，基于 CJK 字符计数和停顿规则
 */

// CJK 字符 Unicode 范围
const CJK_RANGES: [number, number][] = [
	[0x4E00, 0x9FFF],   // CJK Unified Ideographs (中日韩统一表意文字)
	[0x3400, 0x4DBF],   // CJK Unified Ideographs Extension A
	[0x3040, 0x309F],   // Hiragana (日文平假名)
	[0x30A0, 0x30FF],   // Katakana (日文片假名)
	[0xAC00, 0xD7AF],   // Hangul Syllables (韩文音节)
	[0x31C0, 0x31EF],   // CJK Strokes (CJK 笔画)
	[0x3200, 0x32FF],   // Enclosed CJK Letters and Months
	[0x3300, 0x33FF],   // CJK Compatibility
	[0xF900, 0xFAFF],   // CJK Compatibility Ideographs
	[0xFE30, 0xFE4F],   // CJK Compatibility Forms
	[0x2E80, 0x2EFF],   // CJK Radicals Supplement
	[0x2F00, 0x2FDF],   // Kangxi Radicals (康熙部首)
	[0x2FF0, 0x2FFF],   // Ideographic Description Characters
	[0x3000, 0x303F],   // CJK Symbols and Punctuation (CJK 符号和标点)
	[0xFF00, 0xFFEF],   // Halfwidth and Fullwidth Forms (半角/全角形式)
];

/**
 * 检查字符是否为 CJK 字符
 * @param char - 单个字符
 * @returns 是否为 CJK 字符
 */
export function isCJK(char: string): boolean {
	const code = char.codePointAt(0) ?? 0;
	return CJK_RANGES.some(([start, end]) => code >= start && code <= end);
}

/**
 * 计算单行文本的口播时间（秒）
 * @param text - 行文本内容
 * @param speakingRate - 语速（CJK 字符/分钟）
 * @returns 时间（秒）
 */
export function calculateLineTime(text: string, speakingRate: number): number {
	let cjkCount = 0;
	let otherCount = 0;

	for (const char of text) {
		// 跳过所有空格
		if (char === ' ' || char === '\t') {
			continue;
		}
		if (isCJK(char)) {
			cjkCount++;
		} else if (char.trim()) {
			// 拉丁字符/数字/符号：通常读得更快，按 0.4 个 CJK 字符计算
			otherCount++;
		}
	}

	// 有效字符数 = CJK 字符数 + 拉丁字符数 * 0.4
	const effectiveChars = cjkCount + (otherCount * 0.4);

	// 时间（秒）= (有效字符数 / 语速) * 60
	return (effectiveChars / speakingRate) * 60;
}

/**
 * 时间标尺设置接口
 */
export interface TimeRulerSettings {
	speakingRate: number;      // 语速（CJK 字符/分钟）
	pauseDuration: number;      // 停顿时长（秒）
	pauseInterval: number;      // 停顿间隔（行数）
	showTimeRuler: boolean;     // 是否显示时间标尺
	timeFormat: 'mm:ss' | 'ss'; // 时间格式
	skipEmptyLines: boolean;    // 空行不显示时间码
	showInterval: number;       // 每隔几行显示一次时间码（1=每行都显示）
	requiredTag: string;        // 必需的标签（空=不限制）
}

/**
 * 检查行是否为空
 */
function isEmptyLine(line: string): boolean {
	return line.trim() === '';
}

/**
 * 计算所有行的累积时间
 * @param lines - 行文本数组
 * @param settings - 时间标尺设置
 * @returns 每行的累积时间（秒），索引 0 对应第一行开始（0 秒）
 */
export function calculateCumulativeTimes(
	lines: string[],
	settings: TimeRulerSettings
): number[] {
	const times: number[] = [0]; // 第一行开始时间为 0:00

	for (let i = 0; i < lines.length; i++) {
		const lineText = lines[i] ?? '';

		// 空行不计算时间，只保留累积时间
		if (isEmptyLine(lineText)) {
			times.push(times[i] ?? 0);
			continue;
		}

		// 计算当前行的阅读时间
		const lineTime = calculateLineTime(lineText, settings.speakingRate);
		const prevTime = times[i] ?? 0;

		// 检查是否需要添加停顿（从第二行开始，每隔 pauseInterval 行）
		const pause = (i > 0 && i % settings.pauseInterval === 0)
			? settings.pauseDuration
			: 0;

		// 累积时间 = 前一时间 + 当前行时间 + 停顿时间
		times.push(prevTime + lineTime + pause);
	}

	return times;
}

/**
 * 格式化时间为 mm:ss 或 ss 格式
 * @param seconds - 总秒数
 * @param format - 时间格式
 * @returns 格式化后的时间字符串
 */
export function formatTime(seconds: number, format: 'mm:ss' | 'ss'): string {
	const totalSeconds = Math.max(0, Math.round(seconds));

	if (format === 'ss') {
		return totalSeconds.toString();
	}

	// mm:ss 格式
	const mins = Math.floor(totalSeconds / 60);
	const secs = totalSeconds % 60;
	return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 计算文档总时长
 * @param lines - 行文本数组
 * @param settings - 时间标尺设置
 * @returns 总时长（秒）
 */
export function calculateTotalDuration(lines: string[], settings: TimeRulerSettings): number {
	const times = calculateCumulativeTimes(lines, settings);
	return times[times.length - 1] ?? 0;
}

/**
 * 默认设置
 */
export const DEFAULT_SETTINGS: TimeRulerSettings = {
	speakingRate: 250,      // 250 字/分钟
	pauseDuration: 1.0,     // 1 秒停顿
	pauseInterval: 5,       // 每 5 行停顿一次
	showTimeRuler: true,    // 默认显示
	timeFormat: 'mm:ss',    // 默认 mm:ss 格式
	skipEmptyLines: true,   // 空行不显示时间码
	showInterval: 1,        // 每行都显示
	requiredTag: '',        // 默认不限制标签
};
