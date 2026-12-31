<template>
  <el-form ref="shareform" :model="formData" label-width="120px" label-suffix=" :">
    <el-form-item :label="T('ID')" prop="id" required>
      {{ formData.id }}
    </el-form-item>
    <el-form-item :label="T('PasswordType')">
      <div>
        <el-radio-group v-model="formData.password_type">
          <el-radio value="once">{{ T('OncePassword') }}</el-radio>
          <el-radio value="fixed">{{ T('FixedPassword') }}</el-radio>
        </el-radio-group>
        <div class="warning" :class="{ fixed: formData.password_type === 'fixed' }">
          {{ T(formData.password_type === 'fixed' ? 'ShareFixedWarning' : 'ShareOnceNote') }}
        </div>
      </div>
    </el-form-item>
    <el-form-item :label="T('Password')" prop="password" required>
      <el-input v-model="formData.password" type="password" show-password></el-input>
    </el-form-item>
    <el-form-item :label="T('ExpireTime')" prop="expire" required>
      <el-select v-model="formData.expire">
        <el-option
            v-for="item in expireTimes"
            :key="item.value"
            :label="item.label"
            :value="item.value"
        ></el-option>
      </el-select>
    </el-form-item>
    <el-form-item v-if="link" :label="T('Link')">
      <el-input v-model="link" readonly>
        <template #append>
          <el-button :icon="CopyDocument" @click="copyLink"/>
        </template>
      </el-input>
    </el-form-item>
    <el-form-item>
      <el-button v-if="!link" @click="cancel">{{ T('Cancel') }}</el-button>
      <el-button v-if="!link" :loading="loading" @click="submitShare" type="primary">{{ T('Submit') }}</el-button>
      <el-button v-else @click="cancel" type="success">{{ T('Close') }}</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup>
  import { T } from '@/utils/i18n'
  import { computed, reactive, ref, watch } from 'vue'
  import { getV2ShareUrl } from '@/utils/webclient'
  import { shareByWebClient } from '@/api/address_book'
  import { CopyDocument } from '@element-plus/icons'
  import { handleClipboard } from '@/utils/clipboard'

  const props = defineProps({
    id: String,
    hash: String,
  })
  const emits = defineEmits(['cancel', 'success'])
  const formData = reactive({
    id: props.id,
    password_type: 'once',
    password: '',
    expire: 1800,
    hash: props.hash,
  })
  watch(() => props.id, () => {
    init()
  })
  // Counts up whenever the form is reset, so that late answers can be recognised.
  let request = 0
  const init = () => {
    request++
    loading.value = false
    formData.id = props.id
    formData.hash = props.hash
    formData.password = ''
    formData.expire = 1800
    formData.password_type = 'once'
    link.value = ''
  }
  const link = ref('')
  const expireTimes = computed(() => [
    { label: T('Minutes', { param: 5 }, 5), value: 300 },
    { label: T('Minutes', { param: 30 }, 30), value: 1800 },
    { label: T('Hours', { param: 1 }, 1), value: 3600 },
    { label: T('Days', { param: 1 }, 1), value: 86400 },
    { label: T('Weeks', { param: 1 }, 1), value: 604800 },
    { label: T('Months', { param: 1 }, 1), value: 2592000 },
  ])
  const cancel = () => {
    emits('cancel')
    init()
  }
  const loading = ref(false)
  const submitShare = async () => {
    if (!formData.password) {
      return
    }
    loading.value = true
    const current = ++request
    const res = await shareByWebClient({ ...formData }).catch(_ => false)
    if (current !== request) {
      // the form now belongs to another device, or was closed
      return
    }
    if (res) {
      link.value = getV2ShareUrl(res.data.share_token)
      emits('success')
    }
    loading.value = false
  }

  const copyLink = (e) => {
    handleClipboard(link.value, e)
  }

</script>

<style scoped lang="scss">
.warning {
  line-height: 1.4;

  &.fixed {
    color: var(--el-color-danger);
  }
}

</style>
