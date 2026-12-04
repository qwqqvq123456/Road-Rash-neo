# 本工程无反射、无 JNI，通常不需要额外的 keep 规则。
# 注意：不要写 -keep class <包名>.** { *; }，那会让 R8 完全失效，包体积回到 debug 水平。
# 若开启 R8 后出现 missing class 告警，按告警补 -dontwarn。
