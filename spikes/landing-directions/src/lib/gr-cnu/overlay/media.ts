// 매체는 static/sites/gr-cnu/overlay/media/ 아래에만 있다.
import { asset } from '$app/paths';

/** `asset`의 형은 리포에 있는 파일로 정해진다. 매체는 리포 밖이라 주소를 글로 짓는다. */
const at = asset as unknown as (path: string) => string;

export const media = (file: string) => at(`sites/gr-cnu/overlay/media/${file}`);
