pipeline {
    agent any

    environment {
        REGISTRY       = 'ghcr.io'
        BACKEND_IMAGE  = 'ghcr.io/univnilo5c6/taskflow-backend'
        FRONTEND_IMAGE = 'ghcr.io/univnilo5c6/taskflow-frontend'
        IMAGE_TAG      = "jenkins-${env.BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Unit Tests') {
            steps {
                dir('app/backend') {
                    sh 'npm install && npm test'
                }
            }
        }

        stage('Helm Chart Lint') {
            steps {
                sh '''
                    helm lint deploy/helm/taskflow -f deploy/helm/taskflow/values-dev.yaml
                    helm lint deploy/helm/taskflow -f deploy/helm/taskflow/values-prod.yaml
                '''
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} ./app/backend
                    docker build -t ${FRONTEND_IMAGE}:${IMAGE_TAG} ./app/frontend
                '''
            }
        }

        stage('Security Scan (Trivy)') {
            steps {
                sh '''
                    if command -v trivy >/dev/null 2>&1; then
                        trivy image --severity HIGH,CRITICAL --ignore-unfixed ${BACKEND_IMAGE}:${IMAGE_TAG}
                        trivy image --severity HIGH,CRITICAL --ignore-unfixed ${FRONTEND_IMAGE}:${IMAGE_TAG}
                    else
                        echo "Trivy not installed on Jenkins agent - skipping local scan"
                    fi
                '''
            }
        }

        stage('Push Images to GHCR') {
            when {
                branch 'main'
            }
            steps {
                withCredentials([usernamePassword(credentialsId: 'ghcr-creds', usernameVariable: 'GHCR_USER', passwordVariable: 'GHCR_TOKEN')]) {
                    sh '''
                        echo "$GHCR_TOKEN" | docker login ${REGISTRY} -u "$GHCR_USER" --password-stdin
                        docker push ${BACKEND_IMAGE}:${IMAGE_TAG}
                        docker push ${FRONTEND_IMAGE}:${IMAGE_TAG}
                    '''
                }
            }
        }
    }

    post {
        always {
            echo "Pipeline finished with status: ${currentBuild.currentResult}"
        }
    }
}
