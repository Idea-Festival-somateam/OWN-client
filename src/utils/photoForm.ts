import { Platform } from "react-native";

/** 사진 업로드 본문. 서버는 파일을 `file`이라는 이름으로 받는다 (모집글·프로필·클럽 사진이 같다) */
export async function photoForm(photo: {
  uri: string;
  name: string;
  type: string;
}): Promise<FormData> {
  const form = new FormData();
  if (Platform.OS === "web") {
    // 브라우저의 FormData는 진짜 파일만 받는다. 아래 모양을 넣으면 "[object Object]" 글자로 간다.
    const blob = await (await fetch(photo.uri)).blob();
    form.append("file", blob, photo.name);
  } else {
    // React Native의 FormData는 파일을 { uri, name, type } 모양으로 받는다.
    form.append("file", {
      uri: photo.uri,
      name: photo.name,
      type: photo.type,
    } as unknown as Blob);
  }
  return form;
}
