pluginManagement {
    repositories {
        // 官方源优先（GitHub Actions 可直连，稳定）
        google()
        mavenCentral()
        gradlePluginPortal()
        // 阿里云兜底（仅当官方源不可达时）
        maven("https://maven.aliyun.com/repository/gradle-plugin")
        maven("https://maven.aliyun.com/repository/google")
        maven("https://maven.aliyun.com/repository/public")
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven("https://maven.aliyun.com/repository/google")
        maven("https://maven.aliyun.com/repository/public")
    }
}

rootProject.name = "MotoRash"
include(":app")
