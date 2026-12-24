// 보통 웹 페이지에서 파일을 주는 법. 아이폰과 아이패드는 공유 창(사진에 저장), 나머지는 내려받기.
/** 안드로이드의 공유 창에는 기기에 저장하는 길이 없는 일이 많아 쓰지 않는다. 아이패드는 자기를 맥이라고 한다 */
export const isApple = ({ userAgent, maxTouchPoints }) => /iPhone|iPad|iPod/.test(userAgent) || maxTouchPoints > 1 && /Macintosh/.test(userAgent);
const viaLink = a => { document.body.append(a); a.click(); a.remove(); };

export function makeDownloads({ sheet = isApple(navigator), nav = navigator, click = viaLink } = {}) {
  return {
    async save({ filename, data }) {
      const files = [new File([data], filename, { type: data.type })];
      if (sheet) {
        try { if (nav.canShare?.({ files })) { await nav.share({ files }); return; } } catch (e) { if (e.name === 'AbortError') throw Object.assign(new Error('취소'), { code: 'declined' }); } // 그 밖의 까닭이면 내려받기로
      }
      const a = document.createElement('a'), url = URL.createObjectURL(data);
      a.href = url; a.download = filename; click(a);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
  };
}
