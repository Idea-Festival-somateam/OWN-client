import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  StatusBar,
  Alert,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const COLORS = {
  black: "#111111",
  white: "#FFFFFF",
  gray: "#F5F6F8",
  text: "#555B66",
  subText: "#969DA8",
  border: "#EAECEF",
  orange: "#F37448",
};

const reasons = [
  "욕설이나 괴롭힘",
  "부적절한 모집 내용",
  "스팸 또는 광고",
  "개인정보 노출",
  "기타",
];

export default function Report() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { meetingId, hostName } = useLocalSearchParams<{
    meetingId: string;
    hostName?: string;
  }>();

  const [selectedReason, setSelectedReason] = useState("");
  const [detail, setDetail] = useState("");

  const handleSubmit = () => {
    if (!selectedReason) {
      Alert.alert("신고 사유", "신고 사유를 선택해 주세요.");
      return;
    }

    Alert.alert(
      "신고 접수",
      "신고가 접수되었습니다. 검토 후 조치할 예정입니다.",
      [{ text: "확인", onPress: () => router.back() }],
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      {/* 상단 영역 */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 제목 */}
        <Text style={styles.title}>신고하기</Text>

        <Text style={styles.subtitle}>
          신고 내용은 운영 정책에 따라 검토해요.
        </Text>

        {/* 신고 대상 */}
        <View style={styles.targetBox}>
          <Text style={styles.targetLabel}>신고 대상</Text>

          <Text style={styles.targetName}>
            {hostName || "모임 사용자"} · 사용자 프로필
          </Text>
        </View>

        {/* 신고 사유 */}
        <Text style={styles.reasonTitle}>신고 사유를 선택해 주세요</Text>

        <View style={styles.reasonList}>
          {reasons.map((reason) => {
            const selected = selectedReason === reason;

            return (
              <Pressable
                key={reason}
                style={styles.reasonItem}
                onPress={() => setSelectedReason(reason)}
              >
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioInner} />}
                </View>

                <Text style={styles.reasonText}>{reason}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* 상세 설명 */}
        <Text style={styles.detailTitle}>상세 설명 (선택)</Text>

        <TextInput
          style={styles.detailInput}
          placeholder="추가로 알려주실 내용이 있나요?"
          placeholderTextColor={COLORS.subText}
          value={detail}
          onChangeText={setDetail}
          multiline
          textAlignVertical="top"
        />

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* 신고 접수 버튼 */}
      <View
        style={[
          styles.bottomArea,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <Pressable style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitText}>신고 접수하기</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },

  header: {
    height: 76,
    paddingHorizontal: 28,
    justifyContent: "center",
  },

  backButton: {
    width: 35,
    height: 40,
    justifyContent: "center",
  },

  backIcon: {
    fontSize: 35,
    color: COLORS.black,
  },

  scrollContent: {
    paddingHorizontal: 28,
    paddingBottom: 10,
  },

  title: {
    fontSize: 27,
    fontWeight: "800",
    color: COLORS.black,
    letterSpacing: -0.8,
  },

  subtitle: {
    fontSize: 14,
    color: COLORS.subText,
    marginTop: 10,
  },

  targetBox: {
    height: 87,
    backgroundColor: COLORS.gray,
    borderRadius: 17,
    paddingHorizontal: 20,
    justifyContent: "center",
    marginTop: 56,
  },

  targetLabel: {
    fontSize: 13,
    color: COLORS.subText,
    marginBottom: 9,
  },

  targetName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.black,
  },

  reasonTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.black,
    marginTop: 55,
    marginBottom: 7,
  },

  reasonList: {
    width: "100%",
  },

  reasonItem: {
    height: 65,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  radio: {
    width: 27,
    height: 27,
    borderRadius: 14,
    borderWidth: 1.8,
    borderColor: "#C4CAD0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 19,
  },

  radioSelected: {
    borderColor: COLORS.orange,
  },

  radioInner: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: COLORS.orange,
  },

  reasonText: {
    fontSize: 15,
    color: COLORS.black,
  },

  detailTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.black,
    marginTop: 28,
    marginBottom: 14,
  },

  detailInput: {
    height: 70,
    backgroundColor: COLORS.gray,
    borderRadius: 15,
    paddingHorizontal: 17,
    paddingVertical: 17,
    fontSize: 13,
    color: COLORS.black,
  },

  bottomArea: {
    paddingHorizontal: 28,
    paddingTop: 10,
    backgroundColor: COLORS.white,
  },

  submitButton: {
    height: 57,
    borderRadius: 18,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
  },

  submitText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.white,
  },
});
